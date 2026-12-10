"use client";

import * as actions from "@/app/actions/github";
import type { ActionResult } from "@/app/actions/github";
import type { Evidence, ScanSettings } from "@/lib/core/github/types";
import { notify } from "./notices";
import { toLogin } from "./navigate";
import { applyServerState, getAppState } from "./store";
import type { ApplyRun, ChangeStatus } from "./types";

/*
 * The GitHub module in the browser: each step runs on the server
 * (app/actions/github.ts) and the screen takes the refreshed data back.
 * Problems are shown as notices; functions return null when they failed.
 */

export {
  canSuggest,
  currentBio,
  githubAudit,
  githubCounts,
  githubRepos,
  healthBand,
  HEALTH_BANDS,
  plannedCalls,
  repoCounts,
  repoStage,
  skipReason,
  suggestedBio,
  suggestionsLeft,
} from "./github-selectors";

function take<T>(result: ActionResult<T>): T | null {
  if (!result.ok) {
    notify(result.error);
    if (result.signedOut) toLogin();
    return null;
  }
  if (result.slices) applyServerState(result.slices);
  return result.value;
}

/** Calls an action, turning a lost connection into a notice too. */
async function call<T>(action: () => Promise<ActionResult<T>>) {
  try {
    return take(await action());
  } catch {
    notify("Launchpad could not reach the server. Check your connection.");
    return null;
  }
}

export async function connectGithub(token: string): Promise<boolean> {
  return (await call(() => actions.connectGithub(token))) !== null;
}

export async function disconnectGithub() {
  await call(() => actions.disconnectGithub());
}

export async function setScanSetting<K extends keyof ScanSettings>(
  key: K,
  value: ScanSettings[K],
) {
  const settings = { ...getAppState().github.settings, [key]: value };
  // Shown at once; saved behind.
  applyServerState({ github: { ...getAppState().github, settings } });
  await call(() => actions.saveScanSettings(settings));
}

export type StepResult = {
  state: "done" | "skipped" | "failed";
  message: string;
};

/*
 * A scan is three steps, so the screen can show each repo as it is read
 * (lib/state/github-run.ts runs them): list the repos, read each one, then
 * record the time and forget repos that are gone.
 */

/** The repos a scan will read, or null if it could not start. */
export function listReposToScan(): Promise<string[] | null> {
  return call(() => actions.startScan());
}

/** Reads one repo. Its number of files, or null when it failed. */
export async function scanOne(name: string): Promise<number | null> {
  return call(() => actions.scanRepo(name));
}

/**
 * `names` is every repo the scan listed, read or not: one that failed or was
 * not reached keeps its earlier data instead of disappearing.
 */
export async function finishScan(names: string[]) {
  await call(() => actions.finishScan(names));
}

export async function generateOne(
  name: string,
  hint?: string,
): Promise<StepResult> {
  const result = await call(() => actions.draftRepo(name, hint));
  return result ?? { state: "failed", message: "could not be drafted" };
}

export async function updateProposal(
  name: string,
  patch: {
    description?: string;
    topics?: string[];
    readme?: string;
    status?: "pending" | "approved" | "skipped";
  },
) {
  return (await call(() => actions.updateProposal(name, patch))) !== null;
}

export async function approveAll(min: "high" | "medium") {
  await call(() => actions.approveAll(min));
}

/** Writes every approved proposal to GitHub (or, with `dryRun`, lists it). */
export async function applyApproved(dryRun: boolean): Promise<{
  run: ApplyRun;
  failures: { repo: string; message: string }[];
} | null> {
  return call(() => actions.applyApproved(dryRun));
}

export async function undoApply(name: string) {
  return (await call(() => actions.undoApply(name))) !== null;
}

/** "applied" writes the bio on GitHub; "proposed" puts the old one back. */
export async function setBioStatus(status: ChangeStatus) {
  const action =
    status === "applied" ? "apply" : status === "skipped" ? "skip" : "reset";
  return (await call(() => actions.setBio(action))) !== null;
}

export async function loadEvidence(name: string): Promise<Evidence | null> {
  return call(() => actions.repoEvidence(name));
}
