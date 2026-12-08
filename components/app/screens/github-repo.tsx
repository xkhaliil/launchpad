"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { auditRepo } from "@/lib/core/github/audit";
import {
  DESCRIPTION_MAX,
  TOPIC_PATTERN,
  toTopic,
  validateDraft,
} from "@/lib/core/github/proposal";
import type {
  Evidence,
  RepoProposal,
  RepoSummary,
} from "@/lib/core/github/types";
import { demoNow } from "@/lib/state/clock";
import {
  githubRepos,
  loadEvidence,
  skipReason,
  suggestionsLeft,
  undoApply,
  updateProposal,
} from "@/lib/state/github";
import {
  isRunning,
  type JobStep,
  stepFor,
  suggestFor,
  useGithubJob,
} from "@/lib/state/github-run";
import { ask } from "@/lib/state/questions";
import { useAppState } from "@/lib/state/store";
import { Markdown } from "../markdown";
import { ScreenMotion } from "../motion";
import { btn, Disclosure, inputClass, PageHeader, Segmented } from "../ui";
import { UpgradeButton } from "../upgrade";
import {
  formatDuration,
  relativeTime,
  StatusBadge,
  useNow,
} from "./github-parts";

/*
 * One repository, as gitms's repo page: what the check found, the
 * suggestion to edit and approve (or write again with a correction), and
 * what the AI read to write it.
 */

const SEVERITY = {
  high: "bg-danger",
  medium: "bg-accent",
  low: "bg-ink/25",
} as const;

export function RepoDetail({ name }: { name: string }) {
  const state = useAppState();
  const job = useGithubJob();
  const repo = githubRepos(state, { all: true }).find((r) => r.name === name);
  const proposal = state.github.proposals[name];
  const step = stepFor(job, name);
  const writing =
    isRunning(job) &&
    job.kind === "suggest" &&
    step !== null &&
    (step.state === "working" || step.state === "waiting");
  // Why the last try did not give a suggestion.
  const lastProblem =
    !writing &&
    job?.kind === "suggest" &&
    step &&
    (step.state === "skipped" || step.state === "failed")
      ? step.message
      : null;

  // The evidence is stored with the proposal; fetched when there is one.
  const evidenceKey = proposal ? `${name}@${proposal.generatedAt}` : null;
  const [loaded, setLoaded] = useState<{
    key: string;
    evidence: Evidence | null;
  } | null>(null);
  useEffect(() => {
    if (!evidenceKey) return;
    let live = true;
    void loadEvidence(name).then((evidence) => {
      if (live) setLoaded({ key: evidenceKey, evidence });
    });
    return () => {
      live = false;
    };
  }, [evidenceKey, name]);
  const evidence = loaded?.key === evidenceKey ? loaded.evidence : null;

  const back = (
    <Link href="/github" className={`${btn.ghost} -ml-3`}>
      <ArrowLeft className="size-4" aria-hidden />
      All repositories
    </Link>
  );

  if (!repo || !state.github.scannedAt) {
    return (
      <div className="space-y-4">
        {back}
        <p className="text-ink-muted">
          {repo
            ? "Check your repositories first."
            : "This repository was not in the last check."}
        </p>
      </div>
    );
  }

  const audit = auditRepo(repo, demoNow());
  const nextPending =
    Object.values(state.github.proposals).find(
      (item) => item.status === "pending" && item.name !== name,
    )?.name ?? null;

  return (
    <ScreenMotion id={`github-${name}`} className="space-y-8">
      {back}
      <PageHeader
        title={name}
        stat={audit.score}
        statLabel={`health · ${repo.language ?? "no language"} · updated ${relativeTime(repo.pushedAt)}`}
        actions={proposal ? <StatusBadge status={proposal.status} /> : null}
      >
        <a
          href={`https://github.com/${repo.owner}/${repo.name}`}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
        >
          github.com/{repo.owner}/{repo.name}
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </PageHeader>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-8">
          {writing && step ? <Writing step={step} /> : null}
          {lastProblem ? (
            <p
              role="status"
              className="rounded-2xl bg-accent-soft px-4 py-3 text-sm text-accent-strong"
            >
              {lastProblem}
            </p>
          ) : null}

          {proposal ? (
            <div
              inert={writing}
              className={`space-y-8 transition-opacity ${writing ? "opacity-45" : ""}`}
            >
              <ProposalEditor
                key={proposal.generatedAt}
                proposal={proposal}
                repo={repo}
                nextPending={nextPending}
              />
            </div>
          ) : writing ? null : (
            <SuggestStart repo={repo} />
          )}

          {proposal && proposal.status !== "applied" && !writing ? (
            <WriteAgain name={name} />
          ) : null}
        </div>

        <aside className="space-y-8 lg:sticky lg:top-24 lg:h-fit">
          <section aria-labelledby="audit-title">
            <h2 id="audit-title" className="font-medium">
              What the check found
            </h2>
            {audit.issues.length === 0 ? (
              <p className="mt-2 text-sm text-success">
                Nothing to fix. This repo is in good shape.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {audit.issues.map((issue) => (
                  <li key={issue.code} className="flex gap-2.5 text-sm">
                    <span
                      aria-hidden
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${SEVERITY[issue.severity]}`}
                    />
                    <span>
                      <span className="block font-medium">
                        {issue.title}
                        <span className="sr-only">, {issue.severity}</span>
                      </span>
                      <span className="block text-ink-muted">
                        {issue.automatable
                          ? "The suggestion fixes this."
                          : issue.fix}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {proposal ? (
            <section aria-labelledby="why-title">
              <h2 id="why-title" className="font-medium">
                How it decided
              </h2>
              <p className="mt-2 text-sm">
                <span className="font-medium">
                  {proposal.confidence[0].toUpperCase()}
                  {proposal.confidence.slice(1)} confidence.
                </span>{" "}
                <span className="text-ink-muted">{proposal.reasoning}</span>
              </p>
              {proposal.unknowns.length > 0 ? (
                <>
                  <p className="mt-3 text-sm font-medium">Worth checking</p>
                  <ul className="mt-1 space-y-1 text-sm text-ink-muted">
                    {proposal.unknowns.map((unknown) => (
                      <li key={unknown}>· {unknown}</li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>
          ) : null}

          {evidence ? <EvidencePane evidence={evidence} /> : null}
        </aside>
      </div>
    </ScreenMotion>
  );
}

/** A suggestion for this repo is being written (or is in the queue). */
function Writing({ step }: { step: JobStep }) {
  const now = useNow(true);
  const queued = step.state === "waiting";
  return (
    <section
      aria-live="polite"
      className="rounded-3xl bg-surface p-5 ring-1 ring-line sm:p-6"
    >
      <div className="flex items-start gap-3.5">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"
        >
          <LoaderCircle className="size-5 animate-spin" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-medium">
            {queued
              ? "In the queue"
              : "Reading the code and writing a suggestion"}
          </h2>
          <p className="mt-0.5 text-sm text-ink-muted">
            {queued
              ? "It starts when the repositories before it are done."
              : "You can leave this page: it carries on, and the top bar shows the progress."}
          </p>
        </div>
        {step.startedAt ? (
          <span className="pt-0.5 text-sm text-ink-muted tabular-nums">
            {formatDuration(now - step.startedAt)}
          </span>
        ) : null}
      </div>
      <div
        aria-hidden
        className="mt-4 h-1.5 overflow-hidden rounded-full bg-ink/8"
      >
        <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
      </div>
    </section>
  );
}

/** No suggestion yet: ask for one, with an optional note. */
function SuggestStart({ repo }: { repo: RepoSummary }) {
  const state = useAppState();
  const job = useGithubJob();
  const [hint, setHint] = useState("");
  const reason = skipReason(state, repo, hint);
  const blocked = isRunning(job) && job.kind !== "suggest";
  const keepsReadme =
    repo.files.hasReadme && !state.github.settings.overwriteExistingReadme;
  const left = suggestionsLeft(state);

  return (
    <section className="rounded-3xl border border-dashed border-ink/20 px-6 py-8 sm:px-8">
      <span className="grid size-11 place-items-center rounded-full bg-ink text-paper">
        <Sparkles className="size-5" aria-hidden />
      </span>
      <h2 className="mt-4 text-lg font-medium tracking-tight">
        Get a suggestion for this repo
      </h2>
      <p className="mt-1 max-w-lg text-sm text-ink-muted">
        Launchpad reads the code and suggests{" "}
        {keepsReadme
          ? "a description and topics"
          : "a description, topics and a README"}
        . You check every word before anything changes on GitHub.
      </p>
      {reason ? (
        <p className="mt-3 max-w-lg text-sm text-accent-strong">{reason}</p>
      ) : null}
      {left === 0 ? (
        <div className="mt-5">
          <UpgradeButton
            className={btn.accent}
            label="More suggestions with Pro"
          />
          <p className="mt-2 text-xs text-ink-muted">
            Your free suggestions are used up.
          </p>
        </div>
      ) : (
        <form
          className="mt-5 max-w-lg"
          onSubmit={(event) => {
            event.preventDefault();
            if (!reason) void suggestFor([repo.name], hint);
          }}
        >
          <label className="block">
            <span className="text-sm font-medium">
              Anything the code cannot show?{" "}
              <span className="font-normal text-ink-muted">Optional</span>
            </span>
            <input
              value={hint}
              onChange={(event) => setHint(event.target.value)}
              placeholder="For example: a university group project, I built the API"
              className={`${inputClass} mt-1.5 h-11`}
            />
          </label>
          <button
            type="submit"
            className={`${btn.accent} mt-3`}
            disabled={Boolean(reason) || blocked}
          >
            <Sparkles className="size-4" aria-hidden />
            Suggest a fix
          </button>
        </form>
      )}
    </section>
  );
}

/** A correction outranks inference, never the evidence rule. */
function WriteAgain({ name }: { name: string }) {
  const job = useGithubJob();
  const [hint, setHint] = useState("");
  const blocked = isRunning(job) && job.kind !== "suggest";
  return (
    <section aria-labelledby="again-title">
      <h2 id="again-title" className="font-medium">
        Not quite right?
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Say what it got wrong or what the code cannot show, and it writes the
        suggestion again.
      </p>
      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!hint.trim()) return;
          // The new suggestion replaces this one, edits included.
          if (!(await ask.writeSuggestionAgain(name))) return;
          void suggestFor([name], hint);
          setHint("");
        }}
      >
        <label htmlFor="hint" className="sr-only">
          What to change
        </label>
        <input
          id="hint"
          value={hint}
          onChange={(event) => setHint(event.target.value)}
          placeholder="For example: this was a university assignment"
          className={`${inputClass} h-10`}
        />
        <button
          type="submit"
          className={btn.secondary}
          disabled={blocked || !hint.trim()}
        >
          <RefreshCw className="size-4" aria-hidden />
          Write again
        </button>
      </form>
    </section>
  );
}

type Saving = "approved" | "skipped" | "save" | "undo" | null;

function ProposalEditor({
  proposal,
  repo,
  nextPending,
}: {
  proposal: RepoProposal;
  repo: RepoSummary;
  nextPending: string | null;
}) {
  const [draft, setDraft] = useState(proposal);
  const hasReadme = repo.files.hasReadme;
  /** The suggestion leaves the README on GitHub as it is. */
  const keepsReadme = hasReadme && proposal.readme.trim() === "";
  const [tab, setTab] = useState<"preview" | "edit">("preview");
  const [topic, setTopic] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [saving, setSaving] = useState<Saving>(null);
  const applied = proposal.status === "applied";
  const approved = proposal.status === "approved";
  const dirty =
    draft.description.trim() !== proposal.description ||
    draft.readme !== proposal.readme ||
    draft.topics.join() !== proposal.topics.join();
  // The topics endpoint replaces the set, so those already there are kept.
  const keptTopics = repo.topics.filter((item) => !draft.topics.includes(item));

  const save = async (status?: "approved" | "skipped") => {
    if (status === "approved") {
      const found = validateDraft(draft, { hasReadme });
      setProblems(found);
      if (found.length > 0) return;
    }
    setSaving(status ?? "save");
    setDraft((current) => ({
      ...current,
      description: current.description.trim(),
    }));
    await updateProposal(proposal.name, {
      description: draft.description.trim(),
      topics: draft.topics,
      readme: draft.readme,
      ...(status ? { status } : {}),
    });
    setSaving(null);
  };

  const addTopic = () => {
    const value = toTopic(topic);
    if (value && TOPIC_PATTERN.test(value) && !draft.topics.includes(value)) {
      setDraft({ ...draft, topics: [...draft.topics, value] });
    }
    setTopic("");
  };

  const next = nextPending ? (
    <Link
      href={`/github?repo=${encodeURIComponent(nextPending)}`}
      className={`${btn.ghost} ml-auto`}
    >
      Next: <span className="max-w-40 truncate">{nextPending}</span>
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  ) : null;

  return (
    <>
      <section aria-labelledby="description-title">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="description-title" className="font-medium">
            Description
          </h2>
          <span
            className={`text-xs tabular-nums ${draft.description.length > 320 ? "text-accent-strong" : "text-ink-muted"}`}
          >
            {draft.description.length}/{DESCRIPTION_MAX}
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          Now on GitHub:{" "}
          {repo.description ? (
            <span className="text-ink">{repo.description}</span>
          ) : (
            <span className="italic">nothing</span>
          )}
        </p>
        <label htmlFor="description" className="sr-only">
          New description
        </label>
        <textarea
          id="description"
          rows={2}
          maxLength={DESCRIPTION_MAX}
          readOnly={applied}
          value={draft.description}
          onChange={(event) =>
            setDraft({ ...draft, description: event.target.value })
          }
          className={`${inputClass} mt-2 py-2.5 leading-6`}
        />
      </section>

      <section aria-labelledby="topics-title">
        <h2 id="topics-title" className="font-medium">
          Topics
          <span className="ml-2 text-sm font-normal text-ink-muted">
            3 to 6 words people search for
          </span>
        </h2>
        <ul className="mt-2 flex flex-wrap items-center gap-1.5">
          {draft.topics.map((item) => (
            <li
              key={item}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-ink/5 pr-1 pl-3 font-mono text-[13px]"
            >
              {item}
              {applied ? null : (
                <button
                  type="button"
                  aria-label={`Remove ${item}`}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      topics: draft.topics.filter((t) => t !== item),
                    })
                  }
                  className="grid size-6 place-items-center rounded-full text-ink-muted hover:bg-ink/10 hover:text-ink"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              )}
            </li>
          ))}
          {applied ? null : (
            <li>
              <label htmlFor="new-topic" className="sr-only">
                Add a topic
              </label>
              <input
                id="new-topic"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  addTopic();
                }}
                onBlur={() => topic.trim() && addTopic()}
                placeholder="+ add topic"
                className="h-8 w-28 rounded-full border border-dashed border-ink/25 bg-transparent px-3 font-mono text-[13px] outline-none placeholder:text-ink-muted focus:border-accent"
              />
            </li>
          )}
        </ul>
        {keptTopics.length > 0 ? (
          <p className="mt-2 text-sm text-ink-muted">
            Already on GitHub, and kept:{" "}
            <span className="font-mono text-[13px]">
              {keptTopics.join(", ")}
            </span>
          </p>
        ) : null}
      </section>

      {proposal.homepage ? (
        <p className="text-sm">
          <span className="font-medium">Homepage </span>
          <span className="text-ink-muted">
            {proposal.homepage} (the live link in your profile)
          </span>
        </p>
      ) : null}

      {keepsReadme ? (
        <section
          aria-labelledby="readme-title"
          className="rounded-3xl bg-surface px-5 py-4 ring-1 ring-line"
        >
          <h2 id="readme-title" className="font-medium">
            README
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Your README on GitHub stays as it is: this suggestion changes only
            the description and topics. To have the README rewritten too, turn
            on “Rewrite existing READMEs” in the GitHub settings, then write the
            suggestion again.
          </p>
        </section>
      ) : (
        <section aria-labelledby="readme-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="readme-title" className="font-medium">
              {hasReadme ? "New README" : "README"}
            </h2>
            {applied ? null : (
              <Segmented
                label="README view"
                value={tab}
                options={[
                  { value: "preview", label: "Preview" },
                  { value: "edit", label: "Edit" },
                ]}
                onChange={setTab}
              />
            )}
          </div>
          {tab === "edit" && !applied ? (
            <>
              <label htmlFor="readme" className="sr-only">
                README in Markdown
              </label>
              <textarea
                id="readme"
                rows={22}
                spellCheck={false}
                value={draft.readme}
                onChange={(event) =>
                  setDraft({ ...draft, readme: event.target.value })
                }
                className={`${inputClass} mt-3 py-3 font-mono text-[13px] leading-6`}
              />
            </>
          ) : (
            <div className="mt-3 max-h-[36rem] overflow-y-auto rounded-3xl bg-surface p-5 ring-1 ring-line sm:p-7">
              <Markdown source={draft.readme} />
            </div>
          )}
        </section>
      )}

      {problems.length > 0 ? (
        <ul role="alert" className="space-y-1 text-sm text-danger">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      ) : null}

      {/* The decision, always within reach while reading a long README. */}
      <div className="sticky bottom-24 z-20 lg:bottom-4">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-surface/95 px-3 py-2.5 shadow-float ring-1 ring-line backdrop-blur-md">
          {applied ? (
            <>
              <p className="mr-auto flex items-center gap-2 px-1 text-sm text-success">
                <Check className="size-4" strokeWidth={2.5} aria-hidden />
                Published {relativeTime(proposal.applied?.at ?? null)}. The
                earlier version is saved.
              </p>
              <button
                type="button"
                className={btn.secondary}
                disabled={saving !== null}
                onClick={async () => {
                  if (!(await ask.undoPublish(proposal.name))) return;
                  setSaving("undo");
                  await undoApply(proposal.name);
                  setSaving(null);
                }}
              >
                <RotateCcw className="size-4" aria-hidden />
                {saving === "undo" ? "Undoing…" : "Undo"}
              </button>
            </>
          ) : approved && !dirty ? (
            <>
              <p className="flex items-center gap-2 px-1 text-sm">
                <Check
                  className="size-4 text-success"
                  strokeWidth={2.5}
                  aria-hidden
                />
                Approved
              </p>
              <Link href="/github#publish" className={btn.secondary}>
                Go to Publish
              </Link>
              <button
                type="button"
                className={btn.ghost}
                disabled={saving !== null}
                onClick={() => save("skipped")}
              >
                {saving === "skipped" ? "Skipping…" : "Skip instead"}
              </button>
              {next}
            </>
          ) : (
            <>
              <button
                type="button"
                className={btn.primary}
                disabled={saving !== null}
                onClick={() => save("approved")}
              >
                {saving === "approved" ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" aria-hidden />
                    Approving…
                  </>
                ) : dirty ? (
                  "Save and approve"
                ) : (
                  "Approve"
                )}
              </button>
              {dirty ? (
                <button
                  type="button"
                  className={btn.secondary}
                  disabled={saving !== null}
                  onClick={() => save()}
                >
                  {saving === "save" ? "Saving…" : "Save edits"}
                </button>
              ) : null}
              {proposal.status === "skipped" ? (
                <span className="px-2 text-sm text-ink-muted">Skipped</span>
              ) : (
                <button
                  type="button"
                  className={btn.ghost}
                  disabled={saving !== null}
                  onClick={() => save("skipped")}
                >
                  {saving === "skipped" ? "Skipping…" : "Skip"}
                </button>
              )}
              {next}
            </>
          )}
        </div>
      </div>
    </>
  );
}

const TABS = ["deps", "files", "commits", "code"] as const;

/** What the model was shown, so a wrong answer can be traced. */
function EvidencePane({ evidence }: { evidence: Evidence }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("deps");
  const counts = {
    deps: evidence.manifests.length,
    files: evidence.tree.length,
    commits: evidence.commitMessages.length,
    code: evidence.entrypoints.length,
  };
  const labels = {
    deps: "Libraries",
    files: "Files",
    commits: "Commits",
    code: "Code",
  };

  return (
    <section aria-labelledby="evidence-title">
      <Disclosure
        summary={
          <span id="evidence-title">
            What it read · {(evidence.bytes / 1024).toFixed(1)} KB
          </span>
        }
      >
        <div className="flex gap-1" role="tablist" aria-label="What it read">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                tab === id
                  ? "bg-ink text-paper"
                  : "text-ink-muted hover:bg-ink/5"
              }`}
            >
              {labels[id]} <span className="opacity-60">{counts[id]}</span>
            </button>
          ))}
        </div>
        <div className="mt-2 max-h-64 overflow-auto rounded-2xl bg-ink/4 p-3 font-mono text-xs leading-5 text-ink-muted">
          {tab === "files" ? (
            <pre className="whitespace-pre-wrap">
              {evidence.tree.join("\n") || "(no files read)"}
            </pre>
          ) : null}
          {tab === "deps" ? (
            evidence.manifests.length === 0 ? (
              <p>No dependency manifests found.</p>
            ) : (
              evidence.manifests.map((manifest) => (
                <div key={manifest.file} className="mb-3 last:mb-0">
                  <p className="text-ink">
                    {manifest.file} ({manifest.ecosystem})
                  </p>
                  <p className="whitespace-pre-wrap">
                    {manifest.dependencies.join(", ") || "(none)"}
                  </p>
                </div>
              ))
            )
          ) : null}
          {tab === "commits" ? (
            <pre className="whitespace-pre-wrap">
              {evidence.commitMessages.map((m) => `· ${m}`).join("\n") ||
                "(none read)"}
            </pre>
          ) : null}
          {tab === "code" ? (
            evidence.entrypoints.length === 0 ? (
              <p className="text-accent-strong">
                No entry-point files could be read. Read the suggestion with
                extra care.
              </p>
            ) : (
              evidence.entrypoints.map((file) => (
                <div key={file.path} className="mb-3 last:mb-0">
                  <p className="text-ink">{file.path}</p>
                  <pre className="whitespace-pre-wrap">
                    {file.text.slice(0, 1500)}
                  </pre>
                </div>
              ))
            )
          ) : null}
        </div>
      </Disclosure>
    </section>
  );
}
