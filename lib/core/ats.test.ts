import { describe, expect, it } from "vitest";
import { sampleProfile } from "@/lib/testing/fixtures";
import { atsReport, cliches, firstPerson, weakPhrases } from "./ats";
import {
  cvPlainText,
  defaultCvOptions,
  readCv,
  skillGroups,
  visibleSections,
  withTemplate,
} from "./cv-layout";
import { extractKeywords, extractSoftSkills } from "./keywords";
import type { Profile } from "./types";

const check = (report: ReturnType<typeof atsReport>, id: string) =>
  report.checks.find((item) => item.id === id);

describe("ATS report", () => {
  it("scores a strong profile well, in three parts without a job ad", () => {
    const report = atsReport(sampleProfile);
    expect(report.score).toBeGreaterThanOrEqual(85);
    expect(report.verdict).toBe("excellent");
    expect(report.categories.map((part) => part.id)).toEqual([
      "essentials",
      "content",
      "format",
    ]);
    expect(report.categories.reduce((sum, part) => sum + part.max, 0)).toBe(
      100,
    );
  });

  it("names the bullets that need work, and marks them", () => {
    const report = atsReport(sampleProfile);
    const weak = check(report, "weak");
    expect(weak?.passed).toBe(false);
    expect(weak?.items).toEqual(["“Responsible for grading assignments”"]);
    expect(report.marks["Responsible for grading assignments"]).toEqual(
      expect.arrayContaining([
        "Starts without an action verb",
        "No measurable result",
        "Weak phrase: “responsible for”",
      ]),
    );
  });

  it("gives partial credit: fixing bullets raises the score", () => {
    const worse: Profile = {
      ...sampleProfile,
      experiences: sampleProfile.experiences.map((item) => ({
        ...item,
        bullets: item.bullets.map(() => "I worked on various things"),
      })),
    };
    const before = atsReport(worse);
    const after = atsReport(sampleProfile);
    expect(before.score).toBeLessThan(after.score);
    expect(check(before, "pronouns")?.passed).toBe(false);
    const verbs = check(before, "verbs");
    expect(verbs?.ratio).toBeGreaterThan(0);
    expect(verbs?.ratio).toBeLessThan(1);
  });

  it("flags an invalid email and what the parser could not read", () => {
    const report = atsReport({ ...sampleProfile, email: "ada@example" });
    expect(check(report, "email")?.passed).toBe(false);
    expect(check(report, "readback")?.fix).toContain("email");
  });

  it("matches a job ad: keywords, title, soft skills", () => {
    const report = atsReport(sampleProfile, {
      job: {
        title: "Junior Backend Engineer (m/w/d)",
        text: "Go and Kotlin services on Kubernetes with PostgreSQL. You communicate well and write unit tests.",
      },
    });
    expect(report.categories.map((part) => part.id)).toContain("match");
    expect(report.match?.title).toBe(true);
    expect(report.match?.keywords.matched).toEqual(
      expect.arrayContaining(["Go", "PostgreSQL"]),
    );
    expect(report.match?.keywords.missing).toEqual(
      expect.arrayContaining(["Kotlin", "Kubernetes", "Unit testing"]),
    );
    expect(report.match?.soft.missing).toContain("Communication");
  });

  it("only counts sections that are on the page", () => {
    const hidden = atsReport(sampleProfile, {
      options: { ...defaultCvOptions, hidden: ["projects"] },
    });
    expect(hidden.stats.bullets).toBeLessThan(
      atsReport(sampleProfile).stats.bullets,
    );
  });
});

describe("ATS wording rules", () => {
  it("finds weak phrases, clichés and first person", () => {
    expect(weakPhrases("Responsible for the build")).toEqual([
      "responsible for",
    ]);
    expect(weakPhrases("Built the API")).toEqual([]);
    expect(cliches("A hard working team player")).toEqual([
      "team player",
      "hard-working",
    ]);
    expect(cliches("Used dynamic programming")).toEqual([]);
    expect(firstPerson("I built my own parser")).toBe(true);
    expect(firstPerson("Built an iOS app")).toBe(false);
  });

  it("knows the new skills and leaves look-alike words alone", () => {
    expect(extractKeywords("Spring Boot, FastAPI and Tailwind")).toEqual(
      expect.arrayContaining(["Spring Boot", "FastAPI", "Tailwind CSS"]),
    );
    expect(extractKeywords("Our spring internship")).toEqual([]);
    expect(extractKeywords("You will excel at this")).toEqual([]);
    expect(extractSoftSkills("A collaborative team, eager to learn")).toEqual([
      "Teamwork",
      "Curiosity",
    ]);
  });
});

describe("CV layout and the ATS reader", () => {
  it("writes the plain text in the page's order and reads it back", () => {
    const text = cvPlainText(sampleProfile);
    expect(text.split("\n")[0]).toBe("Ada Lovelace");
    expect(text).toContain("\nEXPERIENCE\n");
    const parsed = readCv(text);
    expect(parsed.email).toBe(sampleProfile.email);
    expect(parsed.phone).toBe(sampleProfile.phone);
    expect(parsed.positions).toHaveLength(sampleProfile.experiences.length);
    expect(parsed.sections[0]).toBe("Summary");
  });

  it("follows the chosen order and hides what is switched off", () => {
    const options = {
      ...withTemplate(defaultCvOptions, "technical"),
      hidden: ["languages" as const],
    };
    const sections = visibleSections(sampleProfile, options);
    expect(sections.indexOf("projects")).toBeLessThan(
      sections.indexOf("experience"),
    );
    expect(sections).not.toContain("languages");
    expect(cvPlainText(sampleProfile, options)).toContain(
      "Programming languages: ",
    );
  });

  it("groups skills by kind", () => {
    expect(
      skillGroups([
        { name: "Go", category: "language" },
        { name: "React", category: "framework" },
        { name: "Python", category: "language" },
      ]),
    ).toEqual([
      ["Programming languages", ["Go", "Python"]],
      ["Frameworks", ["React"]],
    ]);
  });
});
