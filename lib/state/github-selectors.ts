import {
  applyScanFilters,
  auditAccount,
  auditRepo,
  prioritise,
} from "@/lib/core/github/audit";
import { MIN_TOPICS, planCalls } from "@/lib/core/github/proposal";
import { FREE_LIMITS } from "@/lib/core/plans";
import type { PlannedCall, RepoSummary } from "@/lib/core/github/types";
import { demoNow } from "./clock";
import type { AppState } from "./types";

/*
 * What the GitHub screens show, derived from the last scan. Pure functions,
 * so the server (scores) and the browser (screens) agree.
 */

/** The scanned repos, after the scan settings unless `all`. */
export function githubRepos(
  state: AppState,
  { all = false }: { all?: boolean } = {},
): RepoSummary[] {
  const repos = state.github.repos;
  return all ? repos : applyScanFilters(repos, state.github.settings);
}

export function githubAudit(state: AppState, now = demoNow()) {
  const repos = githubRepos(state);
  const audit = auditAccount(
    state.github.connection?.login ?? "",
    repos,
    state.github.scannedAt ?? "",
    now,
  );
  return { repos, audit, priority: prioritise(audit, repos) };
}

/** The suggested GitHub bio, from the profile only. GitHub allows 160. */
export function suggestedBio(state: AppState): string {
  const { headline, skills, location } = state.profile;
  return [
    headline,
    skills
      .slice(0, 3)
      .map((skill) => skill.name)
      .join(", "),
    location.split(",")[0],
  ]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" · ")
    .slice(0, 160);
}

export function currentBio(state: AppState): string {
  return state.github.connection?.bio ?? "";
}

/** True when there is a bio worth proposing: one we can build that differs. */
export function bioWorthProposing(state: AppState): boolean {
  const suggestion = suggestedBio(state);
  return (
    state.profile.headline.trim() !== "" &&
    suggestion !== currentBio(state).trim()
  );
}

export function githubCounts(state: AppState) {
  const connected = state.github.connection !== null;
  const scanned = connected && state.github.scannedAt !== null;
  const proposals = Object.values(state.github.proposals);
  const count = (status: string) =>
    proposals.filter((proposal) => proposal.status === status).length;
  const bioPending =
    scanned && state.github.bio === "proposed" && bioWorthProposing(state);
  return {
    connected,
    scanned,
    bioPending,
    pendingRepos: count("pending"),
    /** Everything waiting for a decision, bio included. */
    pending: count("pending") + (bioPending ? 1 : 0),
    approved: count("approved"),
    applied: count("applied"),
  };
}

/**
 * Why a suggestion would be skipped before reading the code, or null. The
 * same rule as the server's (lib/server/github/service.ts, draft).
 */
export function skipReason(
  state: AppState,
  repo: RepoSummary,
  hint?: string,
): string | null {
  if (state.github.proposals[repo.name]?.status === "applied") {
    return "Already published. Undo it first to get a new suggestion.";
  }
  if (
    !hint?.trim() &&
    repo.files.hasReadme &&
    !state.github.settings.overwriteExistingReadme &&
    repo.description?.trim() &&
    repo.topics.length >= MIN_TOPICS
  ) {
    return "The description, topics and README are all there. To improve the README too, turn on “Rewrite existing READMEs” in the GitHub settings, or add a note below.";
  }
  return null;
}

/** Suggestions Free can still write; null means no limit (Pro). */
export function suggestionsLeft(state: AppState): number | null {
  return state.plan === "pro"
    ? null
    : Math.max(
        0,
        FREE_LIMITS.githubDrafts - Object.keys(state.github.proposals).length,
      );
}

/** True when a suggestion can improve this repo and it has none to act on. */
export function canSuggest(state: AppState, repo: RepoSummary): boolean {
  const proposal = state.github.proposals[repo.name];
  if (proposal && proposal.status !== "failed") return false;
  if (skipReason(state, repo)) return false;
  return auditRepo(repo, demoNow()).issues.some((issue) => issue.automatable);
}

/* ------------------------------------------------ one set of counts --- */

/** Health bands, the same on every screen (meters, the dashboard). */
export const HEALTH_BANDS = [
  { id: "good", label: "Good", min: 80 },
  { id: "fair", label: "Fair", min: 50 },
  { id: "weak", label: "Weak", min: 0 },
] as const;
export type HealthBand = (typeof HEALTH_BANDS)[number]["id"];

export function healthBand(score: number): HealthBand {
  return score >= 80 ? "good" : score >= 50 ? "fair" : "weak";
}

/**
 * Where one repo stands, a single answer every screen counts by:
 * - published: its suggestion is live on GitHub;
 * - suggested: a suggestion waits for review or publishing;
 * - to-improve: a suggestion can be written now;
 * - done: nothing to do (fine already, skipped, or covered).
 */
export type RepoStage = "published" | "suggested" | "to-improve" | "done";

export function repoStage(state: AppState, repo: RepoSummary): RepoStage {
  const status = state.github.proposals[repo.name]?.status;
  if (status === "applied") return "published";
  if (status === "pending" || status === "approved") return "suggested";
  return canSuggest(state, repo) ? "to-improve" : "done";
}

/** Every GitHub count the screens show, from one place. */
export function repoCounts(state: AppState, now = demoNow()) {
  const { repos, audit } = githubAudit(state, now);
  const stages: Record<RepoStage, number> = {
    published: 0,
    suggested: 0,
    "to-improve": 0,
    done: 0,
  };
  for (const repo of repos) stages[repoStage(state, repo)] += 1;
  const bands: Record<HealthBand, number> = { good: 0, fair: 0, weak: 0 };
  for (const repo of audit.repos) bands[healthBand(repo.score)] += 1;
  return {
    total: repos.length,
    stages,
    bands,
    averageScore: audit.averageScore,
  };
}

/** The calls applying every approved proposal would make. */
export function plannedCalls(state: AppState): PlannedCall[] {
  const repos = state.github.repos;
  return Object.values(state.github.proposals)
    .filter((proposal) => proposal.status === "approved")
    .flatMap((proposal) => {
      const repo = repos.find((r) => r.name === proposal.name);
      return repo ? planCalls(repo, proposal) : [];
    });
}
