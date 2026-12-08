import {
  deriveFileFacts,
  pickEntrypoints,
  trimTree,
} from "@/lib/core/github/audit";
import { MANIFEST_FILES, parseManifest } from "@/lib/core/github/manifests";
import type {
  Evidence,
  ParsedManifest,
  RepoSummary,
} from "@/lib/core/github/types";
import { fromBase64, type GithubClient } from "./api";

/*
 * Reading a GitHub account: repos, file trees and the evidence bundle the
 * model is shown. Ported from gitms (core/github/repos.ts and
 * core/analyze/fingerprint.ts; MIT, © 2026 gitms contributors).
 */

/** The fields of GitHub's repository object the app uses. */
export type ApiRepo = {
  id: number;
  name: string;
  owner: { login: string };
  description: string | null;
  topics?: string[];
  language: string | null;
  stargazers_count: number;
  fork: boolean;
  archived: boolean;
  private: boolean;
  size: number;
  default_branch: string;
  homepage: string | null;
  license: { spdx_id: string | null } | null;
  created_at: string;
  pushed_at: string | null;
};

export type ApiUser = {
  id: number;
  login: string;
  name: string | null;
  bio: string | null;
  location: string | null;
};

const encode = encodeURIComponent;

/** Every repo the token's user owns, most recently pushed first. */
export function listOwnedRepos(gh: GithubClient) {
  return gh.paginate<ApiRepo>(
    "/user/repos?affiliation=owner&per_page=100&sort=pushed&direction=desc",
  );
}

export async function readTree(
  gh: GithubClient,
  owner: string,
  repo: string,
  branch: string,
) {
  try {
    const tree = await gh.get<{
      tree: { path?: string }[];
      truncated?: boolean;
    }>(
      `/repos/${encode(owner)}/${encode(repo)}/git/trees/${encode(branch)}?recursive=1`,
    );
    return {
      paths: tree.tree.map((node) => node.path ?? "").filter(Boolean),
      truncated: Boolean(tree.truncated),
      ok: true,
    };
  } catch {
    // 409 for an empty repo, 404 for a missing branch: nothing to read.
    return { paths: [] as string[], truncated: false, ok: false };
  }
}

export function toSummary(
  repo: ApiRepo,
  tree: { paths: string[]; truncated: boolean; ok: boolean },
): RepoSummary {
  return {
    name: repo.name,
    owner: repo.owner.login,
    description: repo.description,
    topics: repo.topics ?? [],
    language: repo.language,
    stars: repo.stargazers_count,
    isFork: repo.fork,
    isArchived: repo.archived,
    isPrivate: repo.private,
    isEmpty: repo.size === 0,
    defaultBranch: repo.default_branch || "main",
    homepage: repo.homepage || null,
    license: repo.license?.spdx_id ?? null,
    createdAt: repo.created_at,
    pushedAt: repo.pushed_at,
    sizeKb: repo.size,
    files: deriveFileFacts(tree),
  };
}

export async function getFile(
  gh: GithubClient,
  owner: string,
  repo: string,
  path: string,
  maxBytes = 32_000,
) {
  try {
    const file = await gh.get<{
      type: string;
      content?: string;
      size: number;
      sha: string;
    }>(
      `/repos/${encode(owner)}/${encode(repo)}/contents/${path.split("/").map(encode).join("/")}`,
    );
    if (file.type !== "file" || !file.content || file.size > maxBytes * 4) {
      return null;
    }
    const text = fromBase64(file.content);
    // A NUL byte early on means a binary file.
    if (text.slice(0, 1024).includes("\0")) return null;
    return { path, text: text.slice(0, maxBytes), sha: file.sha };
  } catch {
    return null;
  }
}

/** The repo's README wherever it is (README.md, docs/README…), or null. */
export async function getReadme(gh: GithubClient, owner: string, repo: string) {
  try {
    const readme = await gh.get<{ path: string; content: string; sha: string }>(
      `/repos/${encode(owner)}/${encode(repo)}/readme`,
    );
    return {
      path: readme.path,
      text: fromBase64(readme.content),
      sha: readme.sha,
    };
  } catch {
    return null;
  }
}

const MAX_ENTRYPOINT_BYTES = 6_000;
const MAX_README_BYTES = 12_000;
const MAX_TOTAL_BYTES = 40_000;

/** Everything the model may know about one repo. */
export async function buildEvidence(
  gh: GithubClient,
  repo: RepoSummary,
  profileProject: Evidence["profileProject"],
): Promise<Evidence> {
  const { owner, name } = repo;
  const tree = await readTree(gh, owner, name, repo.defaultBranch);
  const trimmed = trimTree(tree.paths, tree.truncated);

  const [languages, commits, readme] = await Promise.all([
    gh
      .get<Record<string, number>>(
        `/repos/${encode(owner)}/${encode(name)}/languages`,
      )
      .catch(() => ({})),
    gh
      .get<{ commit: { message: string } }[]>(
        `/repos/${encode(owner)}/${encode(name)}/commits?per_page=20`,
      )
      .catch(() => []),
    getReadme(gh, owner, name),
  ]);

  // Only manifests the tree says exist: no guessing 404s.
  const manifestPaths = tree.paths.filter((path) =>
    (MANIFEST_FILES as readonly string[]).includes(path),
  );
  const manifests = (
    await Promise.all(
      manifestPaths.map((path) => getFile(gh, owner, name, path)),
    )
  )
    .map((file) => (file ? parseManifest(file.path, file.text) : null))
    .filter((manifest): manifest is ParsedManifest => manifest !== null);

  let budget = MAX_TOTAL_BYTES;
  const existingReadme = readme
    ? { path: readme.path, text: readme.text.slice(0, MAX_README_BYTES) }
    : null;
  if (existingReadme) budget -= existingReadme.text.length;

  const entrypoints: Evidence["entrypoints"] = [];
  for (const path of pickEntrypoints(trimmed.paths)) {
    if (budget <= MAX_ENTRYPOINT_BYTES) break;
    const file = await getFile(gh, owner, name, path, MAX_ENTRYPOINT_BYTES);
    if (!file) continue;
    entrypoints.push({ path: file.path, text: file.text });
    budget -= file.text.length;
  }

  const evidence: Evidence = {
    repo: {
      name,
      owner,
      description: repo.description,
      topics: repo.topics,
      homepage: repo.homepage,
      license: repo.license,
      stars: repo.stars,
      createdAt: repo.createdAt,
      pushedAt: repo.pushedAt,
      defaultBranch: repo.defaultBranch,
      isFork: repo.isFork,
      isArchived: repo.isArchived,
    },
    languages,
    tree: trimmed.paths,
    treeTruncated: trimmed.truncated,
    manifests,
    existingReadme,
    entrypoints,
    commitMessages: commits
      .map((commit) => commit.commit.message.split("\n")[0] ?? "")
      .filter(Boolean),
    profileProject,
    bytes: 0,
  };
  evidence.bytes = JSON.stringify(evidence).length;
  return evidence;
}
