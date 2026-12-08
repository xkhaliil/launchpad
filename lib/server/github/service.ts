import * as z from "zod";
import type { Prisma } from "@/generated/prisma/client";
import {
  applyScanFilters,
  auditRepo,
  isTooThin,
} from "@/lib/core/github/audit";
import {
  describeApplyError,
  mergeTopics,
  MIN_TOPICS,
  normaliseDraft,
  TOPIC_PATTERN,
  validateDraft,
} from "@/lib/core/github/proposal";
import {
  DEFAULT_SCAN_SETTINGS,
  type Evidence,
  type RepoProposal,
  type RepoSummary,
  type ScanSettings,
} from "@/lib/core/github/types";
import { can, FREE_LIMITS } from "@/lib/core/plans";
import { plannedCalls, suggestedBio } from "@/lib/state/github-selectors";
import type { ApplyRun } from "@/lib/state/types";
import type { SessionUser } from "../auth";
import { providersFor } from "../ai/keys";
import { startAiTurn } from "../ai/observability";
import { draftRepo } from "../ai/writer";
import { db } from "../db";
import { loadState } from "../state";
import { GithubError, githubClient, toBase64, type GithubClient } from "./api";
import {
  type ApiRepo,
  type ApiUser,
  buildEvidence,
  getReadme,
  listOwnedRepos,
  readTree,
  toSummary,
} from "./read";
import { decryptToken, encryptToken } from "./token";

/*
 * The GitHub module on a real account (plan.md, section 6.1): connect with a
 * token, scan, draft, review, apply and undo. gitms's safety rules hold:
 * nothing is written unless approved, README writes pass the current file's
 * sha (a change made on GitHub since gives a 409, never an overwrite), and
 * what was there before is kept for Undo.
 */

/** A problem the student can act on; its message is shown as is. */
export class GithubProblem extends Error {}

const encode = encodeURIComponent;
const repoPath = (owner: string, name: string) =>
  `/repos/${encode(owner)}/${encode(name)}`;
const NO_TREE = { paths: [] as string[], truncated: false, ok: false };

/** Plain words for what GitHub said. */
export function explain(error: unknown): string {
  if (error instanceof GithubProblem) return error.message;
  if (error instanceof GithubError) {
    if (error.status === 401) {
      return "GitHub no longer accepts the token. It may have expired or been revoked: connect again.";
    }
    if (error.status === 403 && /rate limit/i.test(error.message)) {
      return "GitHub's rate limit was reached. Try again in a few minutes.";
    }
    return describeApplyError(error.status);
  }
  return "Something went wrong talking to GitHub. Try again in a moment.";
}

async function connectionFor(userId: string) {
  const connection = await db().githubConnection.findUnique({
    where: { userId },
  });
  if (!connection)
    throw new GithubProblem("Connect your GitHub account first.");
  return {
    connection,
    gh: githubClient(decryptToken(connection.encryptedUserToken)),
  };
}

function settingsOf(stored: unknown): ScanSettings {
  return {
    ...DEFAULT_SCAN_SETTINGS,
    ...(stored && typeof stored === "object"
      ? (stored as Partial<ScanSettings>)
      : {}),
  };
}

async function upsertRepo(
  userId: string,
  githubRepoId: number,
  repo: RepoSummary,
) {
  const data = {
    githubRepoId: BigInt(githubRepoId),
    description: repo.description,
    topics: repo.topics,
    language: repo.language,
    stars: repo.stars,
    isFork: repo.isFork,
    isArchived: repo.isArchived,
    isPrivate: repo.isPrivate,
    isEmpty: repo.isEmpty,
    defaultBranch: repo.defaultBranch,
    homepage: repo.homepage,
    license: repo.license,
    files: repo.files as unknown as Prisma.InputJsonValue,
    sizeKb: repo.sizeKb,
    healthScore: auditRepo(repo).score,
    repoCreatedAt: new Date(repo.createdAt),
    lastPushedAt: repo.pushedAt ? new Date(repo.pushedAt) : null,
    scannedAt: new Date(),
  };
  await db().githubRepo.upsert({
    where: { userId_name: { userId, name: repo.name } },
    create: { userId, name: repo.name, ...data },
    update: data,
  });
}

/** Reads one repo again (after a scan step, an apply or an undo). */
async function rescan(
  gh: GithubClient,
  userId: string,
  owner: string,
  name: string,
) {
  const raw = await gh.get<ApiRepo>(repoPath(owner, name));
  const tree =
    raw.size === 0
      ? NO_TREE
      : await readTree(gh, raw.owner.login, raw.name, raw.default_branch);
  const summary = toSummary(raw, tree);
  await upsertRepo(userId, raw.id, summary);
  return { summary, files: tree.paths.length };
}

/* ------------------------------------------------------------ connect --- */

const TOKEN = /^(gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})$/;

export async function connect(user: SessionUser, token: string) {
  const value = token.trim();
  if (!TOKEN.test(value)) {
    throw new GithubProblem(
      "That does not look like a GitHub token. It starts with ghp_ or github_pat_.",
    );
  }
  const gh = githubClient(value);
  let me: ApiUser;
  let scopes: string[];
  try {
    const { data, headers } = await gh.request<ApiUser>("GET", "/user");
    me = data;
    scopes = (headers.get("x-oauth-scopes") ?? "")
      .split(",")
      .map((scope) => scope.trim())
      .filter(Boolean);
  } catch (error) {
    if (error instanceof GithubError && error.status === 401) {
      throw new GithubProblem(
        "GitHub did not accept this token. Check it was copied in full and has not expired.",
      );
    }
    throw error;
  }

  const existing = await db().githubConnection.findUnique({
    where: { userId: user.id },
  });
  const fields = {
    githubUserId: BigInt(me.id),
    username: me.login,
    name: me.name,
    bio: me.bio,
    location: me.location,
    encryptedUserToken: encryptToken(value),
    grantedPermissions: scopes,
  };
  await db().$transaction(async (tx) => {
    // Another GitHub account: its scan and proposals do not apply.
    if (existing && existing.githubUserId !== fields.githubUserId) {
      await tx.githubRepo.deleteMany({ where: { userId: user.id } });
      await tx.githubChange.deleteMany({ where: { userId: user.id } });
      await tx.githubConnection.delete({ where: { userId: user.id } });
    }
    await tx.githubConnection.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...fields },
      update: fields,
    });
  });
}

/** Forgets the token, the scan and the proposals. GitHub is not touched. */
export async function disconnect(user: SessionUser) {
  await db().$transaction([
    db().githubChange.deleteMany({ where: { userId: user.id } }),
    db().githubRepo.deleteMany({ where: { userId: user.id } }),
    db().githubConnection.deleteMany({ where: { userId: user.id } }),
  ]);
}

export async function saveSettings(user: SessionUser, input: unknown) {
  const settings = z
    .object({
      includeForks: z.boolean(),
      includeArchived: z.boolean(),
      includePrivate: z.boolean(),
      overwriteExistingReadme: z.boolean(),
    })
    .parse(input);
  await connectionFor(user.id);
  await db().githubConnection.update({
    where: { userId: user.id },
    data: { scanSettings: settings },
  });
}

/* --------------------------------------------------------------- scan --- */

/** Refreshes the profile fields and lists the repos the scan will read. */
export async function startScan(user: SessionUser): Promise<string[]> {
  const { connection, gh } = await connectionFor(user.id);
  const me = await gh.get<ApiUser>("/user");
  await db().githubConnection.update({
    where: { userId: user.id },
    data: {
      username: me.login,
      name: me.name,
      bio: me.bio,
      location: me.location,
    },
  });
  const owned = await listOwnedRepos(gh);
  const settings = settingsOf(connection.scanSettings);
  const kept = applyScanFilters(
    owned.map((repo) => toSummary(repo, NO_TREE)),
    settings,
  );
  return kept.map((repo) => repo.name);
}

export async function scanRepo(user: SessionUser, name: string) {
  const { connection, gh } = await connectionFor(user.id);
  return rescan(gh, user.id, connection.username, name);
}

/** Forgets repos that are gone or filtered out, and records the time. */
export async function finishScan(user: SessionUser, names: string[]) {
  await db().githubRepo.deleteMany({
    where: { userId: user.id, name: { notIn: names } },
  });
  await db().githubConnection.update({
    where: { userId: user.id },
    data: { lastScanAt: new Date() },
  });
}

/* -------------------------------------------------------------- draft --- */

export type StepResult = {
  state: "done" | "skipped" | "failed";
  message: string;
};

async function changeFor(userId: string, repoName: string) {
  return db().githubChange.findFirst({
    where: { userId, target: "repo", repoName },
    orderBy: { updatedAt: "desc" },
  });
}

/** Evidence from GitHub → AI → GitHub's limits → a pending proposal. */
export async function draft(
  user: SessionUser,
  name: string,
  hint?: string,
): Promise<StepResult> {
  const { gh } = await connectionFor(user.id);
  const state = await loadState(user);
  const repo = state.github.repos.find((item) => item.name === name);
  if (!repo)
    return {
      state: "failed",
      message: "Not in the last check. Check your repositories again.",
    };
  if (state.github.proposals[name]?.status === "applied") {
    return {
      state: "skipped",
      message: "Already published. Undo it first to get a new suggestion.",
    };
  }
  // Drafting a repo again does not count; a new repo does.
  if (
    !state.github.proposals[name] &&
    !can(state.plan, "github-draft", Object.keys(state.github.proposals).length)
  ) {
    return {
      state: "skipped",
      message: `Free includes ${FREE_LIMITS.githubDrafts} suggestions. Pro writes the rest.`,
    };
  }

  // A README already there is kept unless rewriting is on; the description
  // and topics are still proposed. With nothing to improve there is nothing
  // to draft, unless the student asked for a correction.
  const keepReadme =
    repo.files.hasReadme && !state.github.settings.overwriteExistingReadme;
  if (
    keepReadme &&
    !hint?.trim() &&
    repo.description?.trim() &&
    repo.topics.length >= MIN_TOPICS
  ) {
    return {
      state: "skipped",
      message:
        "The description, topics and README are all there. To improve the README too, turn on “Rewrite existing READMEs” in the GitHub settings.",
    };
  }

  const project = state.profile.projects.find(
    (item) => item.name.trim().toLowerCase() === name.toLowerCase(),
  );
  const evidence = await buildEvidence(
    gh,
    repo,
    project
      ? {
          name: project.name,
          description: project.description,
          bullets: project.bullets.filter((bullet) => bullet.trim()),
          ...(project.liveUrl
            ? {
                liveUrl: project.liveUrl.startsWith("http")
                  ? project.liveUrl
                  : `https://${project.liveUrl}`,
              }
            : {}),
        }
      : null,
  );
  // Checked before the README rule: for a near-empty repo this is the
  // useful answer.
  if (isTooThin(evidence)) {
    return {
      state: "skipped",
      message:
        "Not enough code to describe honestly. Consider archiving it or making it private.",
    };
  }
  const drafted = await draftRepo(
    evidence,
    hint,
    await providersFor(user.id),
    startAiTurn(user.id),
    { keepReadme },
  );
  const { value, notes } = normaliseDraft(drafted.value);
  const problems = validateDraft(value, { hasReadme: repo.files.hasReadme });
  if (problems.length > 0) return { state: "failed", message: problems[0] };

  const data = {
    newValue: {
      description: value.description,
      topics: value.topics,
      readme: value.readme,
      ...(value.homepage ? { homepage: value.homepage } : {}),
      reasoning: value.reasoning,
      unknowns: [
        ...value.unknowns,
        ...notes,
        ...(drafted.fellBack
          ? [
              "Written from templates: the AI did not answer. Draft again later.",
            ]
          : []),
      ],
    },
    evidence: evidence as unknown as object,
    confidence: value.confidence,
    status: "pending" as const,
    model: drafted.source,
    error: null,
    appliedAt: null,
    appliedSha: null,
  };
  const existing = await changeFor(user.id, name);
  if (existing) {
    await db().githubChange.update({ where: { id: existing.id }, data });
  } else {
    await db().githubChange.create({
      data: {
        userId: user.id,
        target: "repo",
        repoName: name,
        field: "repo",
        ...data,
      },
    });
  }
  return {
    state: "done",
    message: drafted.keyRefused
      ? "Written from templates: your AI key was refused"
      : drafted.fellBack
        ? "Written from templates: the AI did not answer"
        : keepReadme
          ? `Description and topics ready, ${value.confidence} confidence`
          : `Ready to review, ${value.confidence} confidence`,
  };
}

export async function evidenceFor(user: SessionUser, name: string) {
  const change = await changeFor(user.id, name);
  return (change?.evidence ?? null) as Evidence | null;
}

/* ------------------------------------------------------------- review --- */

const proposalPatch = z
  .object({
    description: z.string().max(350).optional(),
    topics: z.array(z.string().max(50).regex(TOPIC_PATTERN)).max(20).optional(),
    readme: z.string().max(100_000).optional(),
    status: z.enum(["pending", "approved", "skipped"]).optional(),
  })
  .strict();

export async function updateProposal(
  user: SessionUser,
  name: string,
  input: unknown,
) {
  const patch = proposalPatch.parse(input);
  const change = await changeFor(user.id, name);
  if (!change) throw new GithubProblem("There is no proposal for this repo.");
  if (change.status === "applied") {
    throw new GithubProblem(
      "This proposal is applied. Undo it first to change it.",
    );
  }
  const { status, ...fields } = patch;
  await db().githubChange.update({
    where: { id: change.id },
    data: {
      newValue: { ...(change.newValue as object), ...fields },
      ...(status ? { status } : {}),
    },
  });
}

export async function approveAll(user: SessionUser, min: "high" | "medium") {
  await db().githubChange.updateMany({
    where: {
      userId: user.id,
      target: "repo",
      status: "pending",
      confidence: { in: min === "high" ? ["high"] : ["high", "medium"] },
    },
    data: { status: "approved" },
  });
}

/* -------------------------------------------------------------- apply --- */

type OldValue = {
  description: string | null;
  topics: string[];
  homepage: string | null;
  readme: { text: string; sha: string } | null;
  /** False when the proposal kept the README: Undo leaves it alone. */
  readmeWritten?: boolean;
};

async function applyOne(
  gh: GithubClient,
  userId: string,
  repo: RepoSummary,
  proposal: RepoProposal,
) {
  const path = repoPath(repo.owner, repo.name);
  const current = await gh.get<ApiRepo>(path);
  const readme = await getReadme(gh, repo.owner, repo.name);
  // Only README.md at the root can be updated in place.
  if (proposal.readme.trim() && readme && readme.path !== "README.md") {
    throw new GithubProblem(
      `This repo's README is at ${readme.path}, not README.md. Move or rename it first, so there are not two.`,
    );
  }
  // An empty README in the proposal means: keep the one on GitHub.
  const writeReadme = proposal.readme.trim() !== "";
  const oldValue: OldValue = {
    description: current.description,
    topics: current.topics ?? [],
    homepage: current.homepage || null,
    readme: readme ? { text: readme.text, sha: readme.sha } : null,
    readmeWritten: writeReadme,
  };
  // Keep what was there before writing anything, for Undo.
  await db().githubChange.updateMany({
    where: { userId, target: "repo", repoName: repo.name },
    data: { oldValue: oldValue as unknown as Prisma.InputJsonValue },
  });

  await gh.request("PATCH", path, {
    description: proposal.description,
    ...(proposal.homepage && !current.homepage
      ? { homepage: proposal.homepage }
      : {}),
  });
  await gh.request("PUT", `${path}/topics`, {
    names: mergeTopics(current.topics ?? [], proposal.topics),
  });
  const written = writeReadme
    ? await gh.request<{ content: { sha: string } | null }>(
        "PUT",
        `${path}/contents/README.md`,
        {
          message: `docs: ${readme ? "update" : "add"} README\n\nWritten with Launchpad and reviewed before commit.`,
          content: toBase64(proposal.readme),
          branch: current.default_branch,
          ...(readme ? { sha: readme.sha } : {}),
        },
      )
    : null;

  await db().githubChange.updateMany({
    where: { userId, target: "repo", repoName: repo.name },
    data: {
      status: "applied",
      appliedAt: new Date(),
      appliedSha: written?.data.content?.sha ?? null,
      error: null,
    },
  });
  await rescan(gh, userId, repo.owner, repo.name);
}

/**
 * Applies every approved proposal, or with `dryRun` only lists the exact
 * calls. Each repo succeeds or fails on its own.
 */
export async function apply(user: SessionUser, dryRun: boolean) {
  const state = await loadState(user);
  if (!dryRun && !can(state.plan, "github-write")) {
    throw new GithubProblem(
      "Writing repo changes to GitHub is part of Pro. The dry run is free.",
    );
  }
  const approved = Object.values(state.github.proposals).filter(
    (proposal) => proposal.status === "approved",
  );
  const run: ApplyRun = {
    at: new Date().toISOString(),
    dryRun,
    repos: approved.map((proposal) => proposal.name),
    calls: plannedCalls(state),
  };
  const failures: { repo: string; message: string }[] = [];

  const { connection, gh } = await connectionFor(user.id);
  if (!dryRun) {
    for (const proposal of approved) {
      const repo = state.github.repos.find(
        (item) => item.name === proposal.name,
      );
      if (!repo) continue;
      try {
        await applyOne(gh, user.id, repo, proposal);
      } catch (error) {
        const message = explain(error);
        failures.push({ repo: proposal.name, message });
        await db().githubChange.updateMany({
          where: { userId: user.id, target: "repo", repoName: proposal.name },
          data: { status: "failed", error: message },
        });
      }
    }
  }
  const runs = Array.isArray(connection.runs) ? connection.runs : [];
  await db().githubConnection.update({
    where: { userId: user.id },
    data: {
      runs: [run, ...runs].slice(0, 5) as unknown as Prisma.InputJsonValue,
    },
  });
  return { run, failures };
}

/** Launchpad addition: put a repo back as it was before the apply. */
export async function undo(user: SessionUser, name: string) {
  const change = await changeFor(user.id, name);
  if (!change || change.status !== "applied" || !change.oldValue) {
    throw new GithubProblem("There is nothing to undo for this repo.");
  }
  const old = change.oldValue as unknown as OldValue;
  const { connection, gh } = await connectionFor(user.id);
  const path = repoPath(connection.username, name);
  const current = await gh.get<ApiRepo>(path);
  const readme = await getReadme(gh, connection.username, name);
  if (readme && change.appliedSha && readme.sha !== change.appliedSha) {
    throw new GithubProblem(
      "The README changed on GitHub after it was applied. Undo would overwrite that change, so it was not done.",
    );
  }

  await gh.request("PATCH", path, {
    description: old.description ?? "",
    homepage: old.homepage ?? "",
  });
  await gh.request("PUT", `${path}/topics`, { names: old.topics });
  if (old.readmeWritten === false) {
    // The README was kept when applying: nothing to restore.
  } else if (old.readme) {
    await gh.request("PUT", `${path}/contents/README.md`, {
      message: "docs: restore the previous README",
      content: toBase64(old.readme.text),
      branch: current.default_branch,
      ...(readme ? { sha: readme.sha } : {}),
    });
  } else if (readme) {
    await gh.request("DELETE", `${path}/contents/README.md`, {
      message: "docs: remove the README added with Launchpad",
      sha: readme.sha,
      branch: current.default_branch,
    });
  }
  await db().githubChange.update({
    where: { id: change.id },
    data: { status: "approved", appliedAt: null, appliedSha: null },
  });
  await rescan(gh, user.id, connection.username, name);
}

/* ---------------------------------------------------------------- bio --- */

export async function setBio(
  user: SessionUser,
  action: "apply" | "skip" | "reset",
) {
  const { connection, gh } = await connectionFor(user.id);
  const existing = await db().githubChange.findFirst({
    where: { userId: user.id, target: "profile", field: "bio" },
  });
  const save = async (data: {
    status: "pending" | "applied" | "skipped";
    newValue: object;
    oldValue?: object;
    appliedAt?: Date | null;
  }) => {
    if (existing) {
      await db().githubChange.update({ where: { id: existing.id }, data });
    } else {
      await db().githubChange.create({
        data: { userId: user.id, target: "profile", field: "bio", ...data },
      });
    }
  };

  if (action === "apply") {
    const bio = suggestedBio(await loadState(user));
    const previous = connection.bio ?? "";
    await gh.request("PATCH", "/user", { bio });
    await db().githubConnection.update({
      where: { userId: user.id },
      data: { bio },
    });
    await save({
      status: "applied",
      newValue: { bio },
      oldValue: { bio: previous },
      appliedAt: new Date(),
    });
  } else if (action === "skip") {
    await save({ status: "skipped", newValue: {} });
  } else {
    // Back to proposed; if it was applied, put the old bio back on GitHub.
    if (existing?.status === "applied") {
      const previous = String(
        (existing.oldValue as { bio?: string } | null)?.bio ?? "",
      );
      await gh.request("PATCH", "/user", { bio: previous });
      await db().githubConnection.update({
        where: { userId: user.id },
        data: { bio: previous },
      });
    }
    await save({ status: "pending", newValue: {}, appliedAt: null });
  }
}
