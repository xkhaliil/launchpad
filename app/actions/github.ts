"use server";

import { ZodError } from "zod";
import type { Evidence } from "@/lib/core/github/types";
import { NotSignedIn, requireUser, type SessionUser } from "@/lib/server/auth";
import { GithubError } from "@/lib/server/github/api";
import * as service from "@/lib/server/github/service";
import { loadState, recordEvaluation } from "@/lib/server/state";
import type { AppState } from "@/lib/state/types";

/*
 * The GitHub screen's server actions. Each checks who is signed in, does one
 * step, and returns the refreshed GitHub data so the screen can update.
 */

export type GithubSlices = Pick<AppState, "github" | "sources" | "history">;

export type ActionResult<T = null> =
  | { ok: true; value: T; slices?: GithubSlices }
  | { ok: false; error: string; signedOut?: boolean };

async function refreshed(user: SessionUser): Promise<GithubSlices> {
  const history = await recordEvaluation(user);
  const state = await loadState(user);
  return { github: state.github, sources: state.sources, history };
}

async function run<T>(
  work: (user: SessionUser) => Promise<T>,
  { refresh = true }: { refresh?: boolean } = {},
): Promise<ActionResult<T>> {
  try {
    const user = await requireUser();
    const value = await work(user);
    return {
      ok: true,
      value,
      ...(refresh ? { slices: await refreshed(user) } : {}),
    };
  } catch (error) {
    if (error instanceof NotSignedIn) {
      return { ok: false, error: "You are signed out.", signedOut: true };
    }
    if (error instanceof ZodError) {
      return { ok: false, error: "That change is not valid." };
    }
    if (
      error instanceof service.GithubProblem ||
      error instanceof GithubError
    ) {
      return { ok: false, error: service.explain(error) };
    }
    console.error("GitHub action failed", error);
    // Setup problems (a missing key, say) are shown while developing.
    const detail =
      process.env.NODE_ENV === "development" && error instanceof Error
        ? error.message
        : service.explain(error);
    return { ok: false, error: detail };
  }
}

export async function connectGithub(token: string) {
  return run((user) => service.connect(user, String(token)));
}

export async function disconnectGithub() {
  return run((user) => service.disconnect(user));
}

export async function saveScanSettings(settings: unknown) {
  return run((user) => service.saveSettings(user, settings));
}

export async function startScan() {
  return run((user) => service.startScan(user), { refresh: false });
}

export async function scanRepo(name: string) {
  return run(
    async (user) => (await service.scanRepo(user, String(name))).files,
    { refresh: false },
  );
}

export async function finishScan(names: string[]) {
  return run((user) =>
    service.finishScan(user, Array.isArray(names) ? names.map(String) : []),
  );
}

export async function draftRepo(name: string, hint?: string) {
  return run((user) =>
    service.draft(
      user,
      String(name),
      hint ? String(hint).slice(0, 1000) : undefined,
    ),
  );
}

export async function updateProposal(name: string, patch: unknown) {
  return run((user) => service.updateProposal(user, String(name), patch));
}

export async function approveAll(min: "high" | "medium") {
  return run((user) =>
    service.approveAll(user, min === "medium" ? "medium" : "high"),
  );
}

export async function applyApproved(dryRun: boolean) {
  return run((user) => service.apply(user, dryRun !== false));
}

export async function undoApply(name: string) {
  return run((user) => service.undo(user, String(name)));
}

export async function setBio(action: "apply" | "skip" | "reset") {
  const value = action === "apply" || action === "skip" ? action : "reset";
  return run((user) => service.setBio(user, value));
}

export async function repoEvidence(name: string) {
  return run<Evidence | null>(
    (user) => service.evidenceFor(user, String(name)),
    {
      refresh: false,
    },
  );
}
