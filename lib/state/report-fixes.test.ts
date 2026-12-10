import { describe, expect, it } from "vitest";
import { linkedinFromTemplates } from "@/lib/ai/mock";
import { hasEnded } from "@/lib/core/ai-facts";
import { findIssues } from "@/lib/core/consistency";
import { withoutBlankEntries } from "@/lib/core/entries";
import { deriveFileFacts } from "@/lib/core/github/audit";
import type { RepoProposal, RepoSummary } from "@/lib/core/github/types";
import { sampleState } from "@/lib/testing/fixtures";
import { repoCounts, repoStage } from "./github-selectors";
import { cvHasContent, evaluation } from "./selectors";
import { pendingSuggestions } from "./suggestions";

/* The fixes from the December 2026 review, one group per finding. */

describe("a blank new entry does not count yet (1)", () => {
  it("leaves the score alone and is not saved", () => {
    const state = sampleState();
    const before = evaluation(state).total;
    state.profile.experiences.push({
      id: "draft",
      company: "",
      title: "",
      location: "",
      start: "",
      end: null,
      bullets: [""],
    });
    expect(evaluation(state).total).toBe(before);
    expect(
      withoutBlankEntries(state.profile).experiences.map((item) => item.id),
    ).not.toContain("draft");
    // As soon as something is typed, it counts.
    state.profile.experiences.at(-1)!.title = "Intern";
    expect(
      withoutBlankEntries(state.profile).experiences.map((item) => item.id),
    ).toContain("draft");
  });

  it("returns the same profile when nothing is blank", () => {
    const { profile } = sampleState();
    expect(withoutBlankEntries(profile)).toBe(profile);
  });
});

const repo = (name: string, patch: Partial<RepoSummary> = {}): RepoSummary => ({
  name,
  owner: "ada",
  description: "CLI that converts CSV files to JSON",
  topics: ["cli", "python", "csv"],
  language: "Python",
  stars: 0,
  isFork: false,
  isArchived: false,
  isPrivate: false,
  isEmpty: false,
  defaultBranch: "main",
  homepage: null,
  license: "MIT",
  createdAt: "2026-01-01T00:00:00Z",
  pushedAt: "2026-11-01T00:00:00Z",
  sizeKb: 120,
  files: deriveFileFacts({
    paths: ["README.md", "LICENSE", ".gitignore", "main.py"],
    truncated: false,
    ok: true,
  }),
  ...patch,
});

const proposal = (
  name: string,
  status: RepoProposal["status"],
): RepoProposal => ({
  name,
  status,
  generatedAt: "2026-11-18T10:00:00Z",
  model: "test",
  description: "A description",
  topics: ["a", "b", "c"],
  readme: "",
  confidence: "high",
  reasoning: "",
  unknowns: [],
});

describe("GitHub counts agree everywhere (2, 3)", () => {
  const bare = { description: null, topics: [] };
  const state = sampleState();
  state.github.connection = {
    login: "ada",
    name: "Ada Lovelace",
    bio: null,
    location: null,
    scopes: ["repo"],
  };
  state.github.scannedAt = "2026-11-18T10:00:00Z";
  state.github.repos = [
    repo("fine"),
    repo("todo", bare),
    repo("skipped", bare),
    repo("waiting", bare),
    repo("live", bare),
  ];
  state.github.proposals = {
    skipped: proposal("skipped", "skipped"),
    waiting: proposal("waiting", "pending"),
    live: proposal("live", "applied"),
  };

  it("puts each repo in one place, a skipped one not under Suggested", () => {
    const stages = Object.fromEntries(
      state.github.repos.map((item) => [item.name, repoStage(state, item)]),
    );
    expect(stages).toEqual({
      fine: "done",
      todo: "to-improve",
      skipped: "done",
      waiting: "suggested",
      live: "published",
    });
  });

  it("counts stages and health bands from the same repos", () => {
    const counts = repoCounts(state);
    const stageTotal = Object.values(counts.stages).reduce((a, b) => a + b, 0);
    const bandTotal = Object.values(counts.bands).reduce((a, b) => a + b, 0);
    expect(stageTotal).toBe(counts.total);
    expect(bandTotal).toBe(counts.total);
    expect(counts.stages["to-improve"]).toBe(1);
  });
});

describe("names are compared without minding capitals (4)", () => {
  const profile = {
    fullName: "Hedi bou maiza",
    headline: "",
    location: "",
    email: "",
  };

  it("does not flag capitalisation", () => {
    expect(
      findIssues(profile, [
        {
          id: "github",
          label: "GitHub",
          values: { fullName: "Hedi Bou Maiza" },
        },
      ]),
    ).toEqual([]);
  });

  it("offers to capitalise the profile's name, and fixes real differences in the profile", () => {
    const state = sampleState();
    state.profile.fullName = "ada lovelace";
    state.sources.github = { fullName: "Ada Lovelace" };
    const capitals = pendingSuggestions(state, null).find(
      (item) => item.id === "name-capitals",
    );
    expect(capitals).toMatchObject({
      before: "ada lovelace",
      after: "Ada Lovelace",
      target: { kind: "profile-name" },
    });

    state.profile.fullName = "Ada Lovelace";
    state.sources.github = { fullName: "Ada King Lovelace" };
    const differs = pendingSuggestions(state, null).find(
      (item) => item.id === "name-github",
    );
    expect(differs).toMatchObject({
      where: "Profile",
      before: "Ada Lovelace",
      after: "Ada King Lovelace",
      target: { kind: "profile-name" },
    });
  });
});

describe("messages follow what really exists (7)", () => {
  it("shows a CV once there is a name and any part", () => {
    const { profile } = sampleState();
    const student = {
      ...profile,
      headline: "",
      summary: "",
      experiences: [],
      projects: [],
      skills: [],
    };
    expect(cvHasContent(student)).toBe(true);
    expect(cvHasContent({ ...student, educations: [] })).toBe(false);
    expect(cvHasContent({ ...profile, fullName: "" })).toBe(false);
  });
});

describe("finished studies are written in the past tense (8)", () => {
  const now = new Date(2026, 11, 10);

  it("knows when a date range has ended", () => {
    expect(hasEnded("2024-09", now)).toBe(true);
    expect(hasEnded("2026-12", now)).toBe(false);
    expect(hasEnded("2025", now)).toBe(true);
    expect(hasEnded("2026", now)).toBe(false);
    expect(hasEnded(null, now)).toBe(false);
    expect(hasEnded("", now)).toBe(false);
  });

  it("says “I studied” once the education is over", () => {
    const { profile } = sampleState();
    const finished = {
      ...profile,
      educations: [
        {
          id: "e1",
          school: "Tek-UP",
          degree: "Engineering degree",
          field: "Cybersecurity",
          start: "2021-09",
          end: "2024-09",
        },
      ],
    };
    expect(linkedinFromTemplates(finished).about).toContain(
      "I studied Cybersecurity at Tek-UP.",
    );
    const ongoing = {
      ...finished,
      educations: [{ ...finished.educations[0], end: null }],
    };
    expect(linkedinFromTemplates(ongoing).about).toContain(
      "I study Cybersecurity at Tek-UP.",
    );
  });
});
