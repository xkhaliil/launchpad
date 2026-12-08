"use client";

import { Check, LoaderCircle, Minus, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useId } from "react";
import {
  count,
  countSteps,
  dismissJob,
  isRunning,
  type Job,
  type JobStep,
  stopJob,
  summary,
  useGithubJob,
} from "@/lib/state/github-run";
import { btn, Disclosure } from "../ui";
import { formatDuration, useNow } from "./github-parts";

/*
 * How a GitHub job is going (lib/state/github-run.ts): a panel on the GitHub
 * screen, and a chip in the top bar on every screen while it runs.
 */

const SHORT: Record<Job["kind"], string> = {
  scan: "Checking repos",
  suggest: "Writing suggestions",
  publish: "Publishing",
};

function title(job: Job): string {
  const { total } = countSteps(job);
  if (!isRunning(job)) {
    const text = summary(job).replace(/\.$/, "");
    return job.stopping ? `Stopped. ${text}` : text;
  }
  switch (job.kind) {
    case "scan":
      return job.listed
        ? `Checking ${count(total, "repository", "repositories")}`
        : "Getting your list of repositories";
    case "suggest":
      return total === 1
        ? "Writing a suggestion"
        : `Writing ${count(total, "suggestion")}`;
    case "publish":
      return `Publishing to ${count(total, "repository", "repositories")}`;
  }
}

/** What is happening right now, in a few words. */
function activity(job: Job, step: JobStep | undefined): string {
  if (job.kind === "publish") return "Writing the approved changes on GitHub";
  if (!step) return job.listed ? "Starting" : "Asking GitHub for the list";
  return job.kind === "scan"
    ? `Reading ${step.repo}`
    : `${step.repo}: reading the code and writing`;
}

/** "About 2 min left", from how long the finished repos took. */
function timeLeft(job: Job, now: number): string | null {
  const timed = job.steps.filter((step) => step.startedAt && step.endedAt);
  if (timed.length === 0 || job.kind === "publish") return null;
  const average =
    timed.reduce((sum, step) => sum + (step.endedAt! - step.startedAt!), 0) /
    timed.length;
  const waiting = job.steps.filter((step) => step.state === "waiting").length;
  const working = job.steps.find((step) => step.state === "working");
  const left =
    waiting * average +
    (working?.startedAt ? Math.max(0, average - (now - working.startedAt)) : 0);
  if (left < 10_000) return "Almost done";
  if (left < 60_000) return "Less than a minute left";
  return `About ${Math.round(left / 60_000)} min left`;
}

/** "60 read · 2 could not be read". */
function results(job: Job): string {
  const { done, skipped, failed } = countSteps(job);
  const words = {
    scan: ["read", "not reached", "could not be read"],
    suggest: ["ready", "skipped", "failed"],
    publish: ["published", "not sent", "failed"],
  }[job.kind];
  return [
    [done, words[0]],
    [skipped, words[1]],
    [failed, words[2]],
  ]
    .filter(([n]) => Number(n) > 0)
    .map(([n, word]) => `${n} ${word}`)
    .join(" · ");
}

const STEP_ICON: Record<JobStep["state"], ReactNode> = {
  waiting: <span className="size-1.5 rounded-full bg-ink/20" />,
  working: <LoaderCircle className="size-4 animate-spin text-accent" />,
  done: <Check className="size-4 text-success" strokeWidth={2.5} />,
  skipped: <Minus className="size-4 text-ink-muted" />,
  failed: <X className="size-4 text-danger" />,
};

function StepList({ steps, now }: { steps: JobStep[]; now: number }) {
  return (
    <ul className="max-h-72 space-y-2 overflow-y-auto pr-1 pl-6 text-sm">
      {steps.map((step) => (
        <li key={step.id} className="flex items-start gap-3">
          <span className="mt-0.5 grid size-4 shrink-0 place-items-center">
            {STEP_ICON[step.state]}
          </span>
          <span className="min-w-0 flex-1">
            <span className="font-medium">{step.repo}</span>
            {step.message ? (
              <span className="text-ink-muted"> · {step.message}</span>
            ) : step.state === "waiting" ? (
              <span className="text-ink-muted"> · in the queue</span>
            ) : null}
          </span>
          {step.startedAt ? (
            <span className="shrink-0 text-xs text-ink-muted tabular-nums">
              {formatDuration((step.endedAt ?? now) - step.startedAt)}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/**
 * The job on the GitHub screen, when it is one of `kinds`. `actions` are the
 * next steps offered when it has finished (Review the suggestions, say).
 */
export function JobPanel({
  kinds,
  actions,
}: {
  kinds: Job["kind"][];
  actions?: (job: Job) => ReactNode;
}) {
  const job = useGithubJob();
  const id = useId();
  const running = isRunning(job);
  const now = useNow(running);
  if (!job || !kinds.includes(job.kind)) return null;

  const { finished, total, done, failed } = countSteps(job);
  const working = job.steps.find((step) => step.state === "working");
  const eta = running ? timeLeft(job, now) : null;
  const determinate = job.listed && job.kind !== "publish" && total > 0;
  const problems = job.steps.filter(
    (step) => step.state === "failed" || step.state === "skipped",
  );
  const next = !running && actions ? actions(job) : null;

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="rounded-3xl bg-surface p-5 ring-1 ring-line sm:p-6"
    >
      <div className="flex items-start gap-3.5">
        <span
          aria-hidden
          className={`grid size-10 shrink-0 place-items-center rounded-full ${
            running
              ? "bg-accent-soft text-accent"
              : failed > 0 && done === 0
                ? "bg-danger/10 text-danger"
                : "bg-success-soft text-success"
          }`}
        >
          {running ? (
            <LoaderCircle className="size-5 animate-spin" />
          ) : failed > 0 && done === 0 ? (
            <TriangleAlert className="size-5" />
          ) : (
            <Check className="size-5" strokeWidth={2.5} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`${id}-title`} className="font-medium" aria-live="polite">
            {title(job)}
          </h2>
          <p className="mt-0.5 text-sm text-ink-muted">
            {running ? (
              <>
                {activity(job, working)}
                {working?.startedAt ? (
                  <span className="tabular-nums">
                    {" "}
                    · {formatDuration(now - working.startedAt)}
                  </span>
                ) : null}
              </>
            ) : (
              <>
                {results(job)}
                {job.endedAt ? (
                  <span className="tabular-nums">
                    {" "}
                    · took {formatDuration(job.endedAt - job.startedAt)}
                  </span>
                ) : null}
              </>
            )}
          </p>
        </div>
        {running ? (
          determinate ? (
            <span className="pt-0.5 text-sm text-ink-muted tabular-nums">
              {finished} of {total}
            </span>
          ) : null
        ) : (
          <button
            type="button"
            onClick={dismissJob}
            aria-label="Close"
            className={`${btn.icon} -mt-1.5 -mr-1.5`}
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>

      {running ? (
        <>
          <div
            role="progressbar"
            aria-label={title(job)}
            aria-valuemin={0}
            aria-valuemax={determinate ? total : undefined}
            aria-valuenow={determinate ? finished : undefined}
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-ink/8"
          >
            <div
              className={`h-full rounded-full bg-accent transition-[width] duration-500 ${determinate ? "" : "w-1/3 animate-pulse"}`}
              style={
                determinate
                  ? { width: `${Math.max(3, (finished / total) * 100)}%` }
                  : undefined
              }
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-ink-muted">
            <span>
              {job.stopping
                ? "Stopping after this one…"
                : (eta ??
                  "You can keep working: this carries on if you leave the screen.")}
            </span>
            {job.kind === "publish" ? null : (
              <button
                type="button"
                className={`${btn.ghost} -mr-3 h-8`}
                onClick={stopJob}
                disabled={job.stopping}
              >
                Stop
              </button>
            )}
          </div>
        </>
      ) : null}

      {!running && problems.length > 0 && job.kind !== "scan" ? (
        <ul className="mt-4 space-y-1.5 text-sm">
          {problems.slice(0, 4).map((step) => (
            <li key={step.id} className="flex gap-2">
              <span className="mt-0.5 grid size-4 shrink-0 place-items-center">
                {STEP_ICON[step.state]}
              </span>
              <span>
                <span className="font-medium">{step.repo}</span>
                <span className="text-ink-muted"> · {step.message}</span>
              </span>
            </li>
          ))}
          {problems.length > 4 ? (
            <li className="pl-6 text-ink-muted">
              And {problems.length - 4} more in the details.
            </li>
          ) : null}
        </ul>
      ) : null}

      {next ? <div className="mt-5 flex flex-wrap gap-2">{next}</div> : null}

      {job.steps.length > 1 ? (
        <Disclosure className="mt-3 -mb-2" summary="Details">
          <StepList steps={job.steps} now={now} />
        </Disclosure>
      ) : null}
    </section>
  );
}

/** In the top bar, on every screen, while a GitHub job runs. */
export function JobChip({ className = "" }: { className?: string }) {
  const job = useGithubJob();
  if (!isRunning(job)) return null;
  const { finished, total } = countSteps(job);
  const counted = job.listed && job.kind !== "publish";
  return (
    <Link
      href="/github"
      aria-label={`${SHORT[job.kind]}${counted ? `, ${finished} of ${total}` : ""}. Open GitHub.`}
      className={`flex h-10 shrink-0 items-center gap-2 rounded-full bg-surface pr-3.5 pl-3 text-sm whitespace-nowrap ring-1 ring-line transition-colors hover:ring-ink/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${className}`}
    >
      <LoaderCircle className="size-4 animate-spin text-accent" aria-hidden />
      <span aria-hidden className="hidden 2xl:inline">
        {SHORT[job.kind]}
      </span>
      {counted ? (
        <span aria-hidden className="text-ink-muted tabular-nums">
          {finished}/{total}
        </span>
      ) : null}
    </Link>
  );
}
