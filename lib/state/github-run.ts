"use client";

import posthog from "posthog-js";
import { useSyncExternalStore } from "react";
import {
  applyApproved,
  finishScan,
  generateOne,
  listReposToScan,
  scanOne,
  type StepResult,
} from "./github";
import { notify } from "./notices";
import { getAppState } from "./store";

/*
 * The GitHub module's long jobs: checking every repo, writing suggestions,
 * publishing to GitHub. One runs at a time. The job lives here, outside any
 * screen, so it keeps going (and its progress keeps showing) when the
 * student opens a repo or another screen.
 */

export type JobKind = "scan" | "suggest" | "publish";

export type JobStep = {
  /** Unique within the job: a repo can be suggested twice in one job. */
  id: number;
  repo: string;
  state: "waiting" | "working" | "done" | "skipped" | "failed";
  message?: string;
  /** For a suggestion: the student's correction. */
  hint?: string;
  startedAt?: number;
  endedAt?: number;
};

export type Job = {
  id: number;
  kind: JobKind;
  steps: JobStep[];
  startedAt: number;
  /** Null while it runs. */
  endedAt: number | null;
  /** Stop asked: the repo in progress finishes, the rest are left. */
  stopping: boolean;
  /** True once a job's list of repos is known (a scan starts without). */
  listed: boolean;
};

let job: Job | null = null;
let nextJob = 1;
let nextStep = 1;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function set(next: Job | null) {
  job = next;
  emit();
}

function update(id: number, change: (current: Job) => Job) {
  if (job && job.id === id) set(change(job));
}

function patchStep(id: number, stepId: number, patch: Partial<JobStep>) {
  update(id, (current) => ({
    ...current,
    steps: current.steps.map((step) =>
      step.id === stepId ? { ...step, ...patch } : step,
    ),
  }));
}

function newStep(repo: string, hint?: string): JobStep {
  return {
    id: nextStep++,
    repo,
    state: "waiting",
    ...(hint?.trim() ? { hint: hint.trim() } : {}),
  };
}

function start(kind: JobKind, steps: JobStep[], listed = true): number {
  const id = nextJob++;
  set({
    id,
    kind,
    steps,
    startedAt: Date.now(),
    endedAt: null,
    stopping: false,
    listed,
  });
  return id;
}

/* ------------------------------------------------------------- reading --- */

export function getGithubJob(): Job | null {
  return job;
}

export function useGithubJob(): Job | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => job,
    () => null,
  );
}

/** A job that has not finished. */
export type RunningJob = Job & { endedAt: null };

export function isRunning(current: Job | null = job): current is RunningJob {
  return current !== null && current.endedAt === null;
}

/** The latest step for a repo in this job, if it is in it. */
export function stepFor(current: Job | null, repo: string): JobStep | null {
  if (!current) return null;
  for (let index = current.steps.length - 1; index >= 0; index -= 1) {
    if (current.steps[index].repo === repo) return current.steps[index];
  }
  return null;
}

const BUSY: Record<JobKind, string> = {
  scan: "Wait until the check has finished.",
  suggest: "Wait until the suggestions are written.",
  publish: "Wait until publishing has finished.",
};

/** "1 repository", "2 repositories". */
export function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/* ------------------------------------------------------------ controls --- */

/** Closes a finished job's summary. */
export function dismissJob() {
  if (job && !isRunning(job)) set(null);
}

/** Finishes the repo in progress, then stops. */
export function stopJob() {
  if (job && isRunning(job) && job.kind !== "publish") {
    update(job.id, (current) => ({ ...current, stopping: true }));
  }
}

/**
 * True, with a notice, when a job is running that `kind` cannot join. Only
 * suggestions join a running job (of suggestions): they queue up.
 */
function busyWith(kind: JobKind): boolean {
  if (!isRunning(job)) return false;
  if (kind === "suggest" && job.kind === "suggest" && !job.stopping) {
    return false;
  }
  notify(BUSY[job.kind]);
  return true;
}

/** Works through the waiting steps, one at a time, until none or stopped. */
async function drain(
  id: number,
  perform: (step: JobStep) => Promise<StepResult>,
) {
  for (;;) {
    const current = job;
    if (!current || current.id !== id || current.stopping) return;
    const next = current.steps.find((step) => step.state === "waiting");
    if (!next) return;
    patchStep(id, next.id, { state: "working", startedAt: Date.now() });
    const result = await perform(next);
    patchStep(id, next.id, { ...result, endedAt: Date.now() });
  }
}

/** Marks the job finished; repos it did not reach say why. */
function finish(id: number) {
  update(id, (current) => ({
    ...current,
    endedAt: Date.now(),
    steps: current.steps.map((step) =>
      step.state === "waiting" || step.state === "working"
        ? { ...step, state: "skipped", message: "Stopped before this one" }
        : step,
    ),
  }));
  const done = job?.id === id ? job : null;
  if (!done) return;
  // Someone elsewhere in the app hears how it went.
  if (typeof window !== "undefined" && window.location.pathname !== "/github") {
    notify(summary(done), "success");
  }
}

export function countSteps(current: Job) {
  const count = (state: JobStep["state"]) =>
    current.steps.filter((step) => step.state === state).length;
  return {
    total: current.steps.length,
    done: count("done"),
    skipped: count("skipped"),
    failed: count("failed"),
    finished: current.steps.filter(
      (step) => step.state !== "waiting" && step.state !== "working",
    ).length,
  };
}

/** One line on how a finished job went. */
export function summary(current: Job): string {
  const { done } = countSteps(current);
  const repos = count(done, "repository", "repositories");
  switch (current.kind) {
    case "scan":
      return `Checked ${repos}.`;
    case "suggest":
      return done > 0
        ? `${count(done, "suggestion")} ready to review.`
        : "No new suggestions.";
    case "publish":
      return done > 0
        ? `Published to ${repos} on GitHub.`
        : "Nothing was published.";
  }
}

/* ---------------------------------------------------------------- jobs --- */

/** Reads every repo again, one at a time. Read-only on GitHub. */
export async function checkRepos() {
  if (busyWith("scan")) return;
  const id = start("scan", [], false);
  const names = await listReposToScan();
  if (!names) {
    if (job?.id === id) set(null);
    return;
  }
  update(id, (current) => ({
    ...current,
    listed: true,
    steps: names.map((repo) => newStep(repo)),
  }));
  await drain(id, async (step) => {
    const files = await scanOne(step.repo);
    return files === null
      ? { state: "failed", message: "Could not be read" }
      : {
          state: "done",
          message: files
            ? `${files} file${files === 1 ? "" : "s"}`
            : "Empty repository",
        };
  });
  // Every listed repo still exists: one not reached keeps its earlier data.
  await finishScan(names);
  finish(id);
  posthog.capture("github_account_scanned", { repository_count: names.length });
}

/**
 * Writes a suggestion for each repo, one at a time. While suggestions are
 * being written, more repos join the queue instead of waiting.
 */
export async function suggestFor(names: string[], hint?: string) {
  if (names.length === 0 || busyWith("suggest")) return;
  if (isRunning(job) && job.kind === "suggest") {
    const queued = new Set(
      job.steps
        .filter((step) => step.state === "waiting" || step.state === "working")
        .map((step) => step.repo),
    );
    const fresh = names.filter((name) => !queued.has(name));
    update(job.id, (current) => ({
      ...current,
      steps: [...current.steps, ...fresh.map((name) => newStep(name, hint))],
    }));
    return;
  }
  const id = start(
    "suggest",
    names.map((name) => newStep(name, hint)),
  );
  await drain(id, (step) => generateOne(step.repo, step.hint));
  finish(id);
  const done = job?.id === id ? countSteps(job).done : 0;
  if (done > 0) {
    posthog.capture("github_drafts_generated", { repository_count: done });
  }
}

/** Writes every approved proposal to GitHub, in one go. */
export async function publishApproved() {
  if (busyWith("publish")) return;
  const names = Object.values(getAppState().github.proposals)
    .filter((proposal) => proposal.status === "approved")
    .map((proposal) => proposal.name);
  if (names.length === 0) return;
  const now = Date.now();
  const id = start(
    "publish",
    names.map((name) => ({
      ...newStep(name),
      state: "working",
      startedAt: now,
    })),
  );
  const result = await applyApproved(false);
  const failures = new Map(
    (result?.failures ?? []).map((failure) => [failure.repo, failure.message]),
  );
  const sent = new Set(result?.run.repos ?? []);
  update(id, (current) => ({
    ...current,
    steps: current.steps.map((step) => {
      const ended = { ...step, endedAt: Date.now() };
      if (!result) {
        return { ...ended, state: "failed", message: "Nothing was sent" };
      }
      if (failures.has(step.repo)) {
        return { ...ended, state: "failed", message: failures.get(step.repo) };
      }
      return sent.has(step.repo)
        ? { ...ended, state: "done", message: "Published" }
        : { ...ended, state: "skipped", message: "Not approved any more" };
    }),
  }));
  finish(id);
  const published = job?.id === id ? countSteps(job).done : 0;
  if (published > 0) {
    posthog.capture("github_changes_applied", {
      repository_count: published,
    });
  }
}

// Leaving the page would stop a job half way: ask first.
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (event) => {
    if (isRunning(job)) event.preventDefault();
  });
}
