/*
 * A small GitHub REST client (no SDK), used with the student's own token.
 * Every write the app makes goes through apply.ts; this file only talks HTTP.
 */

const BASE = "https://api.github.com";

export class GithubError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export type GithubClient = ReturnType<typeof githubClient>;

export function githubClient(token: string) {
  async function request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<{ data: T; headers: Headers }> {
    const response = await fetch(path.startsWith("http") ? path : BASE + path, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "launchpad",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    if (!response.ok) {
      const detail = (await response.json().catch(() => null)) as {
        message?: string;
      } | null;
      throw new GithubError(
        response.status,
        detail?.message ?? `GitHub answered ${response.status}.`,
      );
    }
    const data =
      response.status === 204 ? (null as T) : ((await response.json()) as T);
    return { data, headers: response.headers };
  }

  return {
    request,
    get: async <T>(path: string) => (await request<T>("GET", path)).data,
    /** Follows GitHub's Link headers; stops at 1000 items. */
    async paginate<T>(path: string): Promise<T[]> {
      const items: T[] = [];
      let next: string | null = path;
      while (next && items.length < 1000) {
        const page: { data: T[]; headers: Headers } = await request<T[]>(
          "GET",
          next,
        );
        items.push(...page.data);
        next =
          /<([^>]+)>;\s*rel="next"/.exec(page.headers.get("link") ?? "")?.[1] ??
          null;
      }
      return items;
    },
  };
}

export const toBase64 = (text: string) =>
  Buffer.from(text, "utf8").toString("base64");
export const fromBase64 = (data: string) =>
  Buffer.from(data.replace(/\s/g, ""), "base64").toString("utf8");
