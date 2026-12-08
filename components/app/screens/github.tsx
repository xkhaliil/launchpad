"use client";

import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GitBranch,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { auditRepo } from "@/lib/core/github/audit";
import type {
  RepoProposal,
  RepoSummary,
  ScanSettings,
} from "@/lib/core/github/types";
import { can, FREE_LIMITS } from "@/lib/core/plans";
import { demoNow } from "@/lib/state/clock";
import {
  canSuggest,
  currentBio,
  disconnectGithub,
  githubAudit,
  githubCounts,
  plannedCalls,
  setBioStatus,
  setScanSetting,
  suggestionsLeft,
  undoApply,
  updateProposal,
} from "@/lib/state/github";
import {
  checkRepos,
  count,
  isRunning,
  type Job,
  publishApproved,
  stepFor,
  suggestFor,
  useGithubJob,
} from "@/lib/state/github-run";
import { ask } from "@/lib/state/questions";
import { useAppState } from "@/lib/state/store";
import type { AppState } from "@/lib/state/types";
import { ScreenMotion } from "../motion";
import { useReview } from "../review";
import {
  btn,
  Disclosure,
  inputClass,
  listClass,
  PageHeader,
  Segmented,
} from "../ui";
import { UpgradeButton } from "../upgrade";
import { ConnectGithub } from "./github-connect";
import { JobPanel } from "./github-job";
import {
  HealthMeter,
  MissingTags,
  pageItems,
  relativeTime,
  StatusBadge,
} from "./github-parts";
import { RepoDetail } from "./github-repo";

/*
 * The GitHub module, built on gitms (plan.md, section 6.1), as four steps a
 * student can follow without knowing GitHub well: check the repos, get
 * suggestions written from the code, review them, publish what was approved.
 * Long jobs run in lib/state/github-run.ts and show their progress here.
 */

/** Suggestions asked for in one go: each takes a while. */
const BATCH = 10;

/** Repositories per page of the list. */
const PAGE_SIZE = 20;

type Stage = "check" | "suggest" | "review" | "publish" | "done";

type Filter = "all" | "needs-work" | "suggested" | "published";

const SCAN_SETTINGS: {
  key: keyof ScanSettings;
  label: string;
  hint?: string;
}[] = [
  {
    key: "includeForks",
    label: "Forks",
    hint: "Copies of other people's projects.",
  },
  { key: "includeArchived", label: "Archived repositories" },
  {
    key: "includePrivate",
    label: "Private repositories",
    hint: "Not on your public profile, but they can still be tidied.",
  },
];

export function GithubScreen() {
  const name = useSearchParams().get("repo");
  return name ? <RepoDetail key={name} name={name} /> : <Repositories />;
}

function scrollToPublish() {
  document
    .getElementById("publish")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function Repositories() {
  const state = useAppState();
  const review = useReview();
  const job = useGithubJob();
  const running = isRunning(job);
  const connected = state.github.connection !== null;
  const scannedAt = state.github.scannedAt;
  const { repos, audit } = githubAudit(state);
  const counts = githubCounts(state);
  const left = suggestionsLeft(state);
  const score = (name: string) =>
    audit.repos.find((item) => item.name === name)?.score ?? 100;

  // Worst first: those are the ones a visitor notices.
  const toSuggest = repos
    .filter((repo) => canSuggest(state, repo))
    .sort((a, b) => score(a.name) - score(b.name));
  const batch = toSuggest.slice(0, Math.min(BATCH, left ?? BATCH));
  const decided = Object.values(state.github.proposals).some(
    (proposal) => proposal.status !== "pending",
  );

  const stage: Stage = !scannedAt
    ? "check"
    : counts.pending > 0
      ? "review"
      : counts.approved > 0
        ? "publish"
        : toSuggest.length > 0
          ? "suggest"
          : "done";

  const steps: JourneyStep[] = [
    {
      id: "check",
      label: "Check",
      detail: scannedAt
        ? `${count(repos.length, "repo")} · ${relativeTime(scannedAt)}`
        : "Read-only",
      done: Boolean(scannedAt),
    },
    {
      id: "suggest",
      label: "Get suggestions",
      detail: !scannedAt
        ? "Written from your code"
        : toSuggest.length > 0
          ? `${count(toSuggest.length, "repo")} to improve`
          : "Nothing left to improve",
      done: Boolean(scannedAt) && toSuggest.length === 0,
    },
    {
      id: "review",
      label: "Review",
      detail:
        counts.pending > 0 ? `${counts.pending} waiting` : "Nothing waiting",
      done: Boolean(scannedAt) && counts.pending === 0 && decided,
    },
    {
      id: "publish",
      label: "Publish",
      detail:
        counts.approved > 0
          ? `${counts.approved} approved`
          : counts.applied > 0
            ? `${counts.applied} published`
            : "Nothing yet",
      done: counts.approved === 0 && counts.applied > 0,
    },
  ];

  const big = `${btn.accent} h-11 px-5`;
  const primary =
    stage === "suggest" ? (
      batch.length === 0 ? (
        <UpgradeButton className={big} label="More suggestions with Pro" />
      ) : (
        <button
          type="button"
          className={big}
          disabled={running}
          onClick={() => suggestFor(batch.map((repo) => repo.name))}
        >
          <Sparkles className="size-4" aria-hidden />
          Suggest fixes for {count(batch.length, "repo")}
        </button>
      )
    ) : stage === "review" ? (
      <button
        type="button"
        className={big}
        onClick={() => review.open({ area: "github" })}
      >
        Review {counts.pending}
        <ArrowRight className="size-4" aria-hidden />
      </button>
    ) : stage === "publish" ? (
      <button type="button" className={big} onClick={scrollToPublish}>
        Publish {counts.approved}
        <ArrowRight className="size-4" aria-hidden />
      </button>
    ) : null;

  const checking = running && job.kind === "scan";

  return (
    <ScreenMotion id="github" className="space-y-8">
      <PageHeader
        title="GitHub"
        stat={scannedAt ? audit.averageScore : undefined}
        statLabel={
          scannedAt
            ? `average health · ${count(repos.length, "repository", "repositories")} · checked ${relativeTime(scannedAt)}`
            : undefined
        }
        actions={
          scannedAt ? (
            <>
              <button
                type="button"
                className={btn.secondary}
                onClick={checkRepos}
                disabled={running}
              >
                <RefreshCw
                  className={`size-4 ${checking ? "animate-spin" : ""}`}
                  aria-hidden
                />
                {checking ? "Checking…" : "Check again"}
              </button>
              {primary}
            </>
          ) : null
        }
      >
        {!connected
          ? "Connect your account to see your repositories as a visitor does, and fix what is missing."
          : stage === "done"
            ? "All caught up: every repository a suggestion can improve has been handled."
            : "Nothing changes on GitHub until you approve it and press Publish."}
      </PageHeader>

      {connected ? <Journey steps={steps} current={stage} /> : null}

      {!connected ? <ConnectGithub /> : null}

      <JobPanel
        kinds={["scan", "suggest"]}
        actions={(finished) => (
          <FinishedActions
            job={finished}
            onReview={() => review.open({ area: "github" })}
          />
        )}
      />

      {connected && !scannedAt && !job ? (
        <section
          data-motion="tile"
          data-motion-hide
          className="rounded-3xl border border-dashed border-ink/20 px-6 py-12 text-center"
        >
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-ink text-paper">
            <GitBranch className="size-5" aria-hidden />
          </span>
          <h2 className="mt-5 text-xl font-medium tracking-tight">
            Check your repositories
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-ink-muted">
            Launchpad reads each one and shows what a visitor misses: a
            description, topics, a README. Nothing on GitHub changes.
          </p>
          <button
            type="button"
            className={`${btn.accent} mt-6 h-11 px-5`}
            onClick={checkRepos}
          >
            Check my repositories
          </button>
        </section>
      ) : null}

      {scannedAt ? (
        <>
          <BioRow />
          <RepoList
            repos={repos}
            score={score}
            suggestable={new Set(toSuggest.map((repo) => repo.name))}
            left={left}
          />
          <PublishSection />
        </>
      ) : null}

      {connected ? <GithubSettings /> : null}
    </ScreenMotion>
  );
}

/* --------------------------------------------------------------- steps --- */

type JourneyStep = {
  id: Exclude<Stage, "done">;
  label: string;
  detail: string;
  done: boolean;
};

/** Where the student is in check → suggest → review → publish. */
function Journey({ steps, current }: { steps: JourneyStep[]; current: Stage }) {
  return (
    <ol
      aria-label="Steps"
      data-motion="tile"
      data-motion-hide
      className="grid grid-cols-2 gap-x-4 gap-y-5 border-y border-line py-5 sm:grid-cols-4 sm:gap-x-0"
    >
      {steps.map((step, index) => {
        const state =
          step.id === current ? "current" : step.done ? "done" : "todo";
        return (
          <li
            key={step.id}
            aria-current={state === "current" ? "step" : undefined}
            className="relative flex items-start gap-3 sm:pr-6"
          >
            {index < steps.length - 1 ? (
              <span
                aria-hidden
                className={`absolute top-4 right-3 left-11 hidden h-px sm:block ${
                  step.done ? "bg-success/35" : "bg-line"
                }`}
              />
            ) : null}
            <span
              aria-hidden
              className={`relative grid size-8 shrink-0 place-items-center rounded-full text-sm font-medium tabular-nums ${
                state === "current"
                  ? "bg-accent text-surface ring-4 ring-accent-soft"
                  : state === "done"
                    ? "bg-success-soft text-success"
                    : "bg-ink/6 text-ink-muted"
              }`}
            >
              {state === "done" ? (
                <Check className="size-4" strokeWidth={2.5} />
              ) : (
                index + 1
              )}
            </span>
            <span className="min-w-0 pt-0.5 sm:relative sm:bg-paper sm:pr-2">
              <span
                className={`block text-sm font-medium ${state === "todo" ? "text-ink-muted" : ""}`}
              >
                {step.label}
                <span className="sr-only">
                  {state === "done"
                    ? ", done"
                    : state === "current"
                      ? ", next"
                      : ""}
                </span>
              </span>
              <span className="block truncate text-sm text-ink-muted">
                {step.detail}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** What to do once suggestions are written. */
function FinishedActions({
  job,
  onReview,
}: {
  job: Job;
  onReview: () => void;
}) {
  const state = useAppState();
  if (job.kind !== "suggest") return null;
  const ready = job.steps.filter(
    (step) =>
      step.state === "done" &&
      state.github.proposals[step.repo]?.status === "pending",
  ).length;
  const outOfFree =
    suggestionsLeft(state) === 0 &&
    job.steps.some((step) => step.message?.startsWith("Free includes"));
  if (ready === 0 && !outOfFree) return null;
  return (
    <>
      {ready > 0 ? (
        <button type="button" className={btn.accent} onClick={onReview}>
          Review {count(ready, "suggestion")}
          <ArrowRight className="size-4" aria-hidden />
        </button>
      ) : null}
      {outOfFree ? (
        <UpgradeButton
          className={ready > 0 ? btn.secondary : btn.accent}
          label="Suggest the rest with Pro"
        />
      ) : null}
    </>
  );
}

/* ----------------------------------------------------------------- bio --- */

/** The GitHub profile itself: today, only the bio (PATCH /user). */
function BioRow() {
  const state = useAppState();
  const review = useReview();
  const counts = githubCounts(state);
  const status = state.github.bio;
  const [busy, setBusy] = useState(false);
  if (!counts.bioPending && status === "proposed") return null;
  const bio = currentBio(state);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-paper"
      >
        <GitBranch className="size-4.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">Your GitHub bio</span>
        <span className="block truncate text-sm text-ink-muted">
          {bio || "No bio yet"}
        </span>
      </span>
      {counts.bioPending ? (
        <button
          type="button"
          className={btn.small}
          onClick={() => review.open({ area: "github", first: "github-bio" })}
        >
          Review the new bio
        </button>
      ) : (
        <span className="flex items-center gap-1 text-sm text-ink-muted">
          {status === "applied" ? "Bio updated" : "New bio skipped"}
          <button
            type="button"
            className={`${btn.ghost} h-8 px-2.5 text-[13px]`}
            disabled={busy}
            onClick={async () => {
              // Applied: undoing writes the old bio back to GitHub.
              if (status === "applied" && !(await ask.restoreBio())) return;
              setBusy(true);
              await setBioStatus("proposed");
              setBusy(false);
            }}
          >
            <RotateCcw className="size-3.5" aria-hidden />
            {busy ? "Undoing…" : "Undo"}
          </button>
        </span>
      )}
    </div>
  );
}

/* ---------------------------------------------------------- repo list --- */

function RepoList({
  repos,
  score,
  suggestable,
  left,
}: {
  repos: RepoSummary[];
  score: (name: string) => number;
  suggestable: ReadonlySet<string>;
  left: number | null;
}) {
  const state = useAppState();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const listTop = useRef<HTMLElement>(null);
  const now = demoNow();

  const needsWork = (repo: RepoSummary) =>
    state.github.proposals[repo.name]?.status !== "applied" &&
    auditRepo(repo, now).issues.some((issue) => issue.automatable);
  const suggested = (repo: RepoSummary) => {
    const status = state.github.proposals[repo.name]?.status;
    return status !== undefined && status !== "applied";
  };
  const published = (repo: RepoSummary) =>
    state.github.proposals[repo.name]?.status === "applied";

  const tally = {
    "needs-work": repos.filter(needsWork).length,
    suggested: repos.filter(suggested).length,
    published: repos.filter(published).length,
  };
  const options = [
    { value: "all" as const, label: `All ${repos.length}` },
    {
      value: "needs-work" as const,
      label: `Needs work ${tally["needs-work"]}`,
    },
    ...(tally.suggested > 0
      ? [{ value: "suggested" as const, label: `Suggested ${tally.suggested}` }]
      : []),
    ...(tally.published > 0
      ? [{ value: "published" as const, label: `Published ${tally.published}` }]
      : []),
  ];
  const active = options.some((option) => option.value === filter)
    ? filter
    : "all";

  const words = query.trim().toLowerCase();
  const shown = repos
    .filter((repo) =>
      active === "needs-work"
        ? needsWork(repo)
        : active === "suggested"
          ? suggested(repo)
          : active === "published"
            ? published(repo)
            : true,
    )
    .filter(
      (repo) =>
        !words ||
        repo.name.toLowerCase().includes(words) ||
        (repo.description ?? "").toLowerCase().includes(words),
    )
    .sort((a, b) => score(a.name) - score(b.name));

  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = shown.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const goTo = (next: number) => {
    setPage(next);
    // Back to the top of the list, if it scrolled out of view.
    const top = listTop.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) {
      listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      ref={listTop}
      aria-labelledby="repos-title"
      data-motion="tile"
      data-motion-hide
      className="scroll-mt-24"
    >
      <h2 id="repos-title" className="sr-only">
        Repositories
      </h2>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Show"
          value={active}
          options={options}
          onChange={(value) => {
            setFilter(value);
            setPage(0);
          }}
        />
        <label className="relative w-full sm:w-64">
          <span className="sr-only">Find a repository</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
            placeholder="Find a repository"
            className={`${inputClass} h-10 pl-10 text-sm`}
          />
        </label>
      </div>
      <ul className={listClass}>
        {visible.map((repo) => (
          <RepoRow
            key={repo.name}
            repo={repo}
            score={score(repo.name)}
            suggestable={suggestable.has(repo.name)}
            left={left}
          />
        ))}
        {shown.length === 0 ? (
          <li className="py-10 text-center text-sm text-ink-muted">
            {words
              ? `No repository matches “${query.trim()}”.`
              : "No repositories here."}
          </li>
        ) : null}
      </ul>
      {shown.length > PAGE_SIZE ? (
        <Pager
          page={current}
          pages={pages}
          from={current * PAGE_SIZE + 1}
          to={current * PAGE_SIZE + visible.length}
          total={shown.length}
          onPage={goTo}
        />
      ) : null}
    </section>
  );
}

function Pager({
  page,
  pages,
  from,
  to,
  total,
  onPage,
}: {
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const step = `${btn.ghost} h-9 px-3`;
  return (
    <nav
      aria-label="Pages"
      className="mt-4 flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-ink-muted tabular-nums">
        {from}–{to} of {total}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={step}
          disabled={page === 0}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft className="size-4" aria-hidden />
          <span className="hidden sm:inline">Previous</span>
          <span className="sr-only sm:hidden">Previous page</span>
        </button>
        <ol className="flex items-center gap-1">
          {pageItems(page, pages).map((item, index) =>
            item === "gap" ? (
              <li
                key={`gap-${index}`}
                aria-hidden
                className="w-6 text-center text-sm text-ink-muted"
              >
                …
              </li>
            ) : (
              <li key={item}>
                <button
                  type="button"
                  aria-label={`Page ${item + 1}`}
                  aria-current={item === page ? "page" : undefined}
                  onClick={() => onPage(item)}
                  className={`grid size-9 place-items-center rounded-full text-sm font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    item === page
                      ? "bg-ink text-paper"
                      : "text-ink-muted hover:bg-ink/5 hover:text-ink"
                  }`}
                >
                  {item + 1}
                </button>
              </li>
            ),
          )}
        </ol>
        <button
          type="button"
          className={step}
          disabled={page >= pages - 1}
          onClick={() => onPage(page + 1)}
        >
          <span className="hidden sm:inline">Next</span>
          <span className="sr-only sm:hidden">Next page</span>
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>
    </nav>
  );
}

function RepoRow({
  repo,
  score,
  suggestable,
  left,
}: {
  repo: RepoSummary;
  score: number;
  suggestable: boolean;
  left: number | null;
}) {
  const state = useAppState();
  const job = useGithubJob();
  const step = stepFor(job, repo.name);
  // Why the last suggestion for it was skipped or failed.
  const note =
    job?.kind === "suggest" &&
    step &&
    (step.state === "skipped" || step.state === "failed") &&
    !state.github.proposals[repo.name]
      ? step.message
      : null;

  return (
    <li className="flex items-center gap-3 py-3.5 sm:gap-5">
      <Link
        href={`/github?repo=${encodeURIComponent(repo.name)}`}
        className="group min-w-0 flex-1 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="flex items-center gap-2">
          <span className="truncate font-medium group-hover:text-accent-strong">
            {repo.name}
          </span>
          {repo.isPrivate ? (
            <span className="shrink-0 text-xs text-ink-muted">private</span>
          ) : null}
          {repo.isFork ? (
            <span className="shrink-0 text-xs text-ink-muted">fork</span>
          ) : null}
        </span>
        {repo.description ? (
          <span className="mt-0.5 block truncate text-sm text-ink-muted">
            {repo.description}
          </span>
        ) : null}
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <MissingTags repo={repo} />
          <span className="text-xs text-ink-muted">
            {repo.language ? `${repo.language} · ` : ""}updated{" "}
            {relativeTime(repo.pushedAt)}
          </span>
        </span>
        {note ? (
          <span className="mt-1 block text-xs text-accent-strong">{note}</span>
        ) : null}
      </Link>
      <span className="flex w-32 shrink-0 justify-end sm:w-36">
        <RowAction
          repo={repo}
          suggestable={suggestable}
          left={left}
          state={state}
        />
      </span>
      <HealthMeter score={score} />
    </li>
  );
}

/** The one thing to do with this repo now, or where it stands. */
function RowAction({
  repo,
  suggestable,
  left,
  state,
}: {
  repo: RepoSummary;
  suggestable: boolean;
  left: number | null;
  state: AppState;
}) {
  const review = useReview();
  const job = useGithubJob();
  const running = isRunning(job);
  const step = stepFor(job, repo.name);
  const proposal = state.github.proposals[repo.name];

  if (running && step?.state === "working") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-accent-strong">
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
        {job.kind === "scan"
          ? "Reading…"
          : job.kind === "publish"
            ? "Publishing…"
            : "Writing…"}
      </span>
    );
  }
  if (running && step?.state === "waiting" && job.kind === "suggest") {
    return <span className="text-sm text-ink-muted">In the queue</span>;
  }

  const small = `${btn.small} h-8`;
  if (proposal?.status === "pending") {
    return (
      <button
        type="button"
        className={`${btn.accent} h-8 px-3.5 text-[13px]`}
        onClick={() =>
          review.open({ area: "github", first: `repo-${repo.name}` })
        }
      >
        Review
      </button>
    );
  }
  if (proposal?.status === "failed") {
    return (
      <button
        type="button"
        className={small}
        disabled={running && job.kind !== "suggest"}
        onClick={() => suggestFor([repo.name])}
      >
        <RefreshCw className="size-3.5" aria-hidden />
        Try again
      </button>
    );
  }
  if (proposal) return <StatusBadge status={proposal.status} />;

  if (suggestable) {
    const blocked = left === 0;
    return (
      <button
        type="button"
        className={small}
        disabled={blocked || (running && job.kind !== "suggest")}
        title={
          blocked
            ? `Free includes ${FREE_LIMITS.githubDrafts} suggestions.`
            : undefined
        }
        onClick={() => suggestFor([repo.name])}
      >
        <Sparkles className="size-3.5" aria-hidden />
        Suggest fix
      </button>
    );
  }
  const fine = !auditRepo(repo, demoNow()).issues.some(
    (issue) => issue.automatable,
  );
  return fine ? (
    <span className="inline-flex items-center gap-1 text-sm text-ink-muted">
      <Check className="size-3.5 text-success" strokeWidth={2.5} aria-hidden />
      Looks good
    </span>
  ) : null;
}

/* ------------------------------------------------------------ publish --- */

/** "New description · 4 topics · new README". */
function changeSummary(proposal: RepoProposal, repo: RepoSummary | undefined) {
  return [
    repo?.description ? "New description" : "Description",
    count(proposal.topics.length, "topic"),
    proposal.readme.trim()
      ? repo?.files.hasReadme
        ? "new README"
        : "README"
      : null,
    proposal.homepage && !repo?.homepage ? "homepage link" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Only approved suggestions are written, after a last confirmation. */
function PublishSection() {
  const state = useAppState();
  const job = useGithubJob();
  const running = isRunning(job);
  const publishing = running && job.kind === "publish";
  const mayWrite = can(state.plan, "github-write");
  const [busy, setBusy] = useState<string | null>(null);
  const proposals = Object.values(state.github.proposals);
  const approved = proposals.filter((p) => p.status === "approved");
  const applied = proposals.filter((p) => p.status === "applied");
  const runs = state.github.runs;
  const repoOf = (name: string) =>
    state.github.repos.find((repo) => repo.name === name);

  if (
    approved.length === 0 &&
    applied.length === 0 &&
    runs.length === 0 &&
    job?.kind !== "publish"
  ) {
    return null;
  }
  const calls = plannedCalls(state);

  return (
    <section
      id="publish"
      aria-labelledby="publish-title"
      className="scroll-mt-24 space-y-4"
    >
      <div>
        <h2 id="publish-title" className="text-lg font-medium tracking-tight">
          Publish to GitHub
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          {approved.length > 0
            ? `${count(approved.length, "approved change")} ready. Nothing is sent until you press Publish.`
            : "Approved suggestions wait here until you publish them."}
        </p>
      </div>

      <JobPanel kinds={["publish"]} />

      {approved.length > 0 ? (
        <>
          <ul className={listClass}>
            {approved.map((proposal) => (
              <li
                key={proposal.name}
                className="flex items-center gap-3 py-3 text-sm"
              >
                <span className="min-w-0 flex-1">
                  <Link
                    href={`/github?repo=${encodeURIComponent(proposal.name)}`}
                    className="font-medium hover:text-accent-strong"
                  >
                    {proposal.name}
                  </Link>
                  <span className="block text-ink-muted">
                    {changeSummary(proposal, repoOf(proposal.name))}
                  </span>
                </span>
                <button
                  type="button"
                  className={`${btn.ghost} h-8 px-2.5 text-[13px]`}
                  disabled={busy !== null || running}
                  onClick={async () => {
                    setBusy(proposal.name);
                    await updateProposal(proposal.name, { status: "pending" });
                    setBusy(null);
                  }}
                >
                  {busy === proposal.name ? "Moving…" : "Back to review"}
                </button>
              </li>
            ))}
          </ul>

          <Disclosure
            summary={`The exact changes on GitHub · ${count(calls.length, "call")}`}
          >
            <ul className="space-y-1 rounded-2xl bg-ink px-4 py-3 font-mono text-xs leading-5 text-paper/80">
              {calls.map((call, index) => (
                <li key={index} className="break-all">
                  <span className="text-glow-1">{call.method}</span> {call.path}
                  <span className="text-paper/50"> · {call.summary}</span>
                </li>
              ))}
            </ul>
          </Disclosure>

          {!mayWrite ? (
            <div>
              <UpgradeButton
                className={`${btn.accent} h-11 px-5`}
                label="Publish to GitHub with Pro"
              />
              <p className="mt-2 text-xs text-ink-muted">
                Checking and suggestions are free. Publishing to GitHub, with
                undo, is part of Pro.
              </p>
            </div>
          ) : (
            <button
              type="button"
              className={`${btn.primary} h-11 px-5`}
              disabled={running}
              onClick={async () => {
                if (await ask.publishToGithub(approved.length)) {
                  void publishApproved();
                }
              }}
            >
              {publishing ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                  Publishing…
                </>
              ) : (
                `Publish ${count(approved.length, "change")} to GitHub`
              )}
            </button>
          )}
        </>
      ) : null}

      {applied.length > 0 ? (
        <div className="pt-2">
          <h3 className="text-sm font-medium">Published</h3>
          <ul className={`mt-2 ${listClass}`}>
            {applied.map((proposal) => {
              const repo = repoOf(proposal.name);
              return (
                <li
                  key={proposal.name}
                  className="flex items-center gap-2 py-3 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{proposal.name}</span>
                    <span className="text-ink-muted">
                      {" "}
                      · {relativeTime(proposal.applied?.at ?? null)}
                    </span>
                  </span>
                  {repo ? (
                    <a
                      href={`https://github.com/${repo.owner}/${repo.name}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className={`${btn.ghost} h-8 px-2.5 text-[13px]`}
                    >
                      View
                      <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  ) : null}
                  <button
                    type="button"
                    className={`${btn.ghost} h-8 px-2.5 text-[13px]`}
                    disabled={busy !== null || running}
                    onClick={async () => {
                      if (!(await ask.undoPublish(proposal.name))) return;
                      setBusy(proposal.name);
                      await undoApply(proposal.name);
                      setBusy(null);
                    }}
                  >
                    <RotateCcw className="size-3.5" aria-hidden />
                    {busy === proposal.name ? "Undoing…" : "Undo"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {runs.length > 0 ? (
        <Disclosure summary={`History · ${runs.length}`}>
          <ul className="space-y-1.5 pl-6 text-sm text-ink-muted">
            {runs.map((run) => (
              <li key={run.at}>
                {run.dryRun ? "Preview" : "Published"} ·{" "}
                {count(run.repos.length, "repo")} ·{" "}
                {count(run.calls.length, "change")} · {relativeTime(run.at)}
              </li>
            ))}
          </ul>
        </Disclosure>
      ) : null}
    </section>
  );
}

/* ----------------------------------------------------------- settings --- */

function GithubSettings() {
  const state = useAppState();
  const job = useGithubJob();
  const [busy, setBusy] = useState(false);
  const settings = state.github.settings;
  const checkbox =
    "mt-0.5 size-4 shrink-0 accent-[var(--color-accent)] cursor-pointer";

  return (
    <Disclosure
      summary={
        <span className="inline-flex items-center gap-2">
          <Settings2 className="size-4" aria-hidden />
          GitHub settings
        </span>
      }
    >
      <div className="grid max-w-3xl gap-x-10 gap-y-6 pt-2 pl-6 sm:grid-cols-2">
        <fieldset>
          <legend className="text-sm font-medium">Also check</legend>
          <ul className="mt-3 space-y-3">
            {SCAN_SETTINGS.map((setting) => (
              <li key={setting.key}>
                <label className="flex cursor-pointer gap-3 text-sm">
                  <input
                    type="checkbox"
                    className={checkbox}
                    checked={settings[setting.key]}
                    onChange={(event) =>
                      setScanSetting(setting.key, event.target.checked)
                    }
                  />
                  <span>
                    {setting.label}
                    {setting.hint ? (
                      <span className="block text-ink-muted">
                        {setting.hint}
                      </span>
                    ) : null}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-muted">
            Used from the next check.
          </p>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-medium">READMEs</legend>
          <label className="mt-3 flex cursor-pointer gap-3 text-sm">
            <input
              type="checkbox"
              className={checkbox}
              checked={settings.overwriteExistingReadme}
              onChange={(event) =>
                setScanSetting("overwriteExistingReadme", event.target.checked)
              }
            />
            <span>
              Rewrite existing READMEs
              <span className="block text-ink-muted">
                Off: a README you already have stays as it is, and only the
                description and topics are suggested. On: a new README is
                suggested too, and the current one is saved first so you can
                undo.
              </span>
            </span>
          </label>
        </fieldset>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-4 text-sm sm:col-span-2">
          <span className="mr-auto text-ink-muted">
            Connected as{" "}
            <span className="font-medium text-ink">
              {state.github.connection?.login}
            </span>
          </span>
          <button
            type="button"
            className={btn.small}
            disabled={busy || isRunning(job)}
            onClick={async () => {
              if (!(await ask.disconnectGithub())) return;
              setBusy(true);
              await disconnectGithub();
              setBusy(false);
            }}
          >
            {busy ? "Disconnecting…" : "Disconnect GitHub"}
          </button>
        </div>
      </div>
    </Disclosure>
  );
}
