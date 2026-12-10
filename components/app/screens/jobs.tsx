"use client";

import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  FileText,
  Mail,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import {
  type DragEvent,
  type FormEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import type { EmailKind } from "@/lib/core/application-emails";
import {
  newApplication,
  type NextStep,
  nextSteps,
  relativeDay,
  shortDate,
  STATUSES,
} from "@/lib/core/applications";
import { atsReport } from "@/lib/core/ats";
import { readJobAd } from "@/lib/state/ai";
import { addJob, setJobStatus } from "@/lib/state/applications";
import { demoNow } from "@/lib/state/clock";
import { useCvPrefs } from "@/lib/state/cv-prefs";
import { newId, useAppState } from "@/lib/state/store";
import type { ApplicationStatus, JobAd } from "@/lib/state/types";
import { ScreenMotion } from "../motion";
import { btn, inputClass, PageHeader, Segmented } from "../ui";
import { GenericDetail, JobDetail, type JobTab } from "./job-detail";
import { MatchMeter, STATUS_DOT, StatusBadge } from "./job-parts";

/*
 * Applications: a tracker for every job the student goes for (plan.md,
 * sections 6.3 and 6.4). Each ad has a status, dates and details, a match
 * score from the ATS check, a cover letter, interview prep and emails. "Up
 * next" says what needs doing; a board shows the pipeline at a glance.
 */

const GENERIC = "generic";

type Filter = "active" | ApplicationStatus | "all";
type Sort = "recent" | "deadline" | "match";

function AddJobAd({
  onAdded,
  onCancel,
}: {
  onAdded: (id: string) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (text.trim().length < 40) return;
    setBusy(true);
    const details = await readJobAd(text);
    const id = newId();
    const job = newApplication({ id, ...details, text: text.trim() });
    addJob(url.trim() ? { ...job, url: url.trim() } : job);
    setBusy(false);
    setText("");
    setUrl("");
    posthog.capture("job_ad_added", {
      found_deadline: Boolean(job.deadline),
      found_work_mode: Boolean(job.workMode),
    });
    onAdded(id);
  };

  return (
    <form
      onSubmit={submit}
      className="rounded-3xl bg-surface p-4 ring-1 ring-line sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="job-text" className="font-medium">
          Paste the job ad
        </label>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel"
          className={btn.icon}
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <p className="mt-0.5 text-sm text-ink-muted">
        Launchpad reads the company, the role, where and how you would work, the
        salary and the closing date when the ad states them.
      </p>
      <textarea
        id="job-text"
        rows={7}
        required
        minLength={40}
        autoFocus
        className={`${inputClass} mt-3 py-2.5 leading-6`}
        placeholder="Copy the whole ad here…"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <label htmlFor="job-url" className="sr-only">
        Link to the posting
      </label>
      <input
        id="job-url"
        type="url"
        className={`${inputClass} mt-2 h-10 text-sm`}
        placeholder="Link to the posting (optional)"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />
      <button type="submit" className={`${btn.primary} mt-3`} disabled={busy}>
        <Sparkles className="size-4" aria-hidden />
        {busy ? "Reading the ad…" : "Add and compare"}
      </button>
    </form>
  );
}

const STEP_ICON: Record<NextStep["kind"], typeof Send> = {
  apply: Send,
  letter: FileText,
  interview: CalendarClock,
  schedule: CalendarClock,
  "follow-up": Mail,
  offer: Trophy,
};

/** Where a next step leads: the application, on the right tab. */
const STEP_TAB: Record<NextStep["kind"], JobTab> = {
  apply: "letter",
  letter: "letter",
  interview: "prep",
  schedule: "details",
  "follow-up": "emails",
  offer: "details",
};

function UpNext({
  steps,
  onOpen,
}: {
  steps: NextStep[];
  onOpen: (step: NextStep) => void;
}) {
  if (steps.length === 0) return null;
  return (
    <section aria-labelledby="next-title" data-motion="tile" data-motion-hide>
      <h2 id="next-title" className="text-lg font-medium tracking-tight">
        Up next
      </h2>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {steps.slice(0, 4).map((step) => {
          const Icon = STEP_ICON[step.kind];
          return (
            <li key={`${step.jobId}-${step.kind}`}>
              <button
                type="button"
                onClick={() => onOpen(step)}
                className="group flex w-full items-center gap-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span
                  aria-hidden
                  className={`grid size-8 shrink-0 place-items-center rounded-full ${
                    step.urgency >= 80
                      ? "bg-accent-soft text-accent-strong"
                      : "bg-ink/5 text-ink-muted"
                  }`}
                >
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1 text-sm">{step.text}</span>
                <ArrowRight
                  className="size-4 shrink-0 text-ink/30 transition-colors group-hover:text-ink"
                  aria-hidden
                />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The pipeline as columns; cards move by dragging or with the arrows. */
function Board({
  jobs,
  match,
  onOpen,
}: {
  jobs: JobAd[];
  match: (id: string) => number | null;
  onOpen: (id: string) => void;
}) {
  const [over, setOver] = useState<ApplicationStatus | null>(null);
  const order = STATUSES.map((status) => status.id);

  const drop = (status: ApplicationStatus) => (event: DragEvent) => {
    event.preventDefault();
    setOver(null);
    const id = event.dataTransfer.getData("text/plain");
    if (id) setJobStatus(id, status);
  };

  return (
    <div
      data-motion="tile"
      data-motion-hide
      className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0"
    >
      <div className="grid min-w-4xl grid-cols-5 gap-3">
        {STATUSES.map((status) => {
          const cards = jobs.filter((job) => job.status === status.id);
          return (
            <section
              key={status.id}
              aria-label={`${status.label}, ${cards.length}`}
              onDragOver={(event) => {
                event.preventDefault();
                setOver(status.id);
              }}
              onDragLeave={() => setOver(null)}
              onDrop={drop(status.id)}
              className={`min-h-64 rounded-2xl p-2 transition-colors ${
                over === status.id ? "bg-accent-soft" : "bg-ink/4"
              }`}
            >
              <h3 className="flex items-center gap-2 px-1.5 py-1 text-sm font-medium">
                <span
                  aria-hidden
                  className={`size-2 rounded-full ${STATUS_DOT[status.id]}`}
                />
                {status.label}
                <span className="font-normal text-ink-muted tabular-nums">
                  {cards.length}
                </span>
              </h3>
              <ul className="mt-1.5 space-y-2">
                {cards.map((job) => {
                  const index = order.indexOf(job.status);
                  const score = match(job.id);
                  const date =
                    job.status === "interview" && job.interviewAt
                      ? `Interview ${shortDate(job.interviewAt)}`
                      : job.status === "saved" && job.deadline
                        ? `Closes ${relativeDay(job.deadline)}`
                        : job.appliedOn
                          ? `Applied ${shortDate(job.appliedOn)}`
                          : null;
                  return (
                    <li
                      key={job.id}
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/plain", job.id);
                        event.dataTransfer.effectAllowed = "move";
                      }}
                      className="group rounded-xl bg-surface p-3 shadow-[0_1px_2px_rgb(26_22_19/0.06)] ring-1 ring-line"
                    >
                      <button
                        type="button"
                        onClick={() => onOpen(job.id)}
                        className="block w-full cursor-grab text-left focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing"
                      >
                        <span className="block text-sm leading-snug font-medium">
                          {job.title || "Untitled role"}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-ink-muted">
                          {job.company || "No company"}
                        </span>
                      </button>
                      <div className="mt-2 flex items-center gap-1">
                        {date ? (
                          <span className="min-w-0 flex-1 truncate text-xs text-ink-muted">
                            {date}
                          </span>
                        ) : (
                          <span className="flex-1" />
                        )}
                        {score !== null ? (
                          <span className="text-xs tabular-nums">
                            <span className="font-medium">{score}</span>
                            <span className="text-ink-muted"> match</span>
                          </span>
                        ) : null}
                        <button
                          type="button"
                          aria-label={`Move ${job.title} back to ${STATUSES[index - 1]?.label ?? ""}`}
                          disabled={index === 0}
                          onClick={() => setJobStatus(job.id, order[index - 1])}
                          className="grid size-6 place-items-center rounded-full text-ink-muted opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-ink/5 hover:text-ink disabled:invisible"
                        >
                          <ArrowLeft className="size-3.5" aria-hidden />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${job.title} on to ${STATUSES[index + 1]?.label ?? ""}`}
                          disabled={index === order.length - 1}
                          onClick={() => setJobStatus(job.id, order[index + 1])}
                          className="grid size-6 place-items-center rounded-full text-ink-muted opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-ink/5 hover:text-ink disabled:invisible"
                        >
                          <ArrowRight className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    </li>
                  );
                })}
                {cards.length === 0 ? (
                  <li className="rounded-xl border border-dashed border-ink/15 px-3 py-6 text-center text-xs text-ink-muted">
                    Drag a card here
                  </li>
                ) : null}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function JobsScreen() {
  const { profile, jobAds } = useAppState();
  const { options } = useCvPrefs();
  const params = useSearchParams();
  // Opens on the newest application still in play (the list shows those).
  const [selectedId, setSelectedId] = useState<string>(
    params.get("ad") ??
      jobAds.find((item) => item.status !== "rejected")?.id ??
      jobAds[0]?.id ??
      GENERIC,
  );
  const [adding, setAdding] = useState(false);
  // The generic letter, asked for: shown even before any job ad exists.
  const [genericChosen, setGenericChosen] = useState(
    params.get("ad") === GENERIC,
  );
  const [view, setView] = useState<"list" | "board">("list");
  const [filter, setFilter] = useState<Filter>("active");
  const [sort, setSort] = useState<Sort>("recent");
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<JobTab>("letter");
  const [email, setEmail] = useState<EmailKind>("follow-up");

  // The job-match part of the ATS check, per ad.
  const scores = useMemo(() => {
    const map = new Map<string, number>();
    for (const job of jobAds) {
      const report = atsReport(profile, {
        job: { title: job.title, text: job.text },
        options,
      });
      const match = report.categories.find((part) => part.id === "match");
      if (match) map.set(job.id, match.score);
    }
    return map;
  }, [profile, jobAds, options]);
  const match = (id: string) => scores.get(id) ?? null;

  const steps = useMemo(() => nextSteps(jobAds, new Date(demoNow())), [jobAds]);
  const count = (status: ApplicationStatus) =>
    jobAds.filter((job) => job.status === status).length;
  const active = jobAds.filter((job) => job.status !== "rejected");

  const words = query.trim().toLowerCase();
  const shown = jobAds
    .filter((job) =>
      filter === "all"
        ? true
        : filter === "active"
          ? job.status !== "rejected"
          : job.status === filter,
    )
    .filter(
      (job) =>
        !words ||
        `${job.title} ${job.company} ${job.location}`
          .toLowerCase()
          .includes(words),
    )
    .sort((a, b) => {
      if (sort === "match") return (match(b.id) ?? -1) - (match(a.id) ?? -1);
      if (sort === "deadline") {
        const da = a.deadline ?? "9999";
        const db = b.deadline ?? "9999";
        return da.localeCompare(db);
      }
      return b.addedOn.localeCompare(a.addedOn);
    });

  const job = jobAds.find((item) => item.id === selectedId);
  const detail = useRef<HTMLDivElement>(null);
  const open = (id: string, nextTab?: JobTab) => {
    setSelectedId(id);
    if (id === GENERIC) setGenericChosen(true);
    if (nextTab) setTab(nextTab);
    setView("list");
    // Bring the detail into view when it is not: under the list on phones,
    // above the fold after scrolling down a long list.
    requestAnimationFrame(() => {
      const box = detail.current?.getBoundingClientRect();
      if (
        box &&
        (window.innerWidth < 1024 ||
          box.top < 0 ||
          box.top > window.innerHeight)
      ) {
        detail.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  };
  const welcome = !job && jobAds.length === 0 && !adding && !genericChosen;

  const filters: { value: Filter; label: string }[] = [
    { value: "active", label: `Active ${active.length}` },
    ...STATUSES.map((status) => ({
      value: status.id as Filter,
      label: `${status.label} ${count(status.id)}`,
    })),
  ];

  return (
    <ScreenMotion id="jobs" className="space-y-8">
      <PageHeader
        title="Applications"
        stat={active.length}
        statLabel={`active · ${count("applied")} applied · ${count("interview")} interview${count("interview") === 1 ? "" : "s"} · ${count("offer")} offer${count("offer") === 1 ? "" : "s"}`}
        actions={
          <>
            {jobAds.length > 0 ? (
              <Segmented
                label="View"
                value={view}
                options={[
                  { value: "list", label: "List" },
                  { value: "board", label: "Board" },
                ]}
                onChange={setView}
              />
            ) : null}
            {adding ? null : (
              <button
                type="button"
                className={btn.primary}
                onClick={() => setAdding(true)}
              >
                <Plus className="size-4" aria-hidden />
                Add job ad
              </button>
            )}
          </>
        }
      />

      {adding ? (
        <AddJobAd
          onAdded={(id) => {
            open(id, "letter");
            setAdding(false);
            setFilter("active");
          }}
          onCancel={() => setAdding(false)}
        />
      ) : null}

      <UpNext
        steps={steps}
        onOpen={(step) => {
          open(step.jobId, STEP_TAB[step.kind]);
          if (step.kind === "follow-up") setEmail("follow-up");
        }}
      />

      {view === "board" ? (
        <Board jobs={jobAds} match={match} onOpen={(id) => open(id)} />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-10">
          <nav aria-label="Applications" data-motion="tile" data-motion-hide>
            {jobAds.length > 0 ? (
              <div className="space-y-2.5">
                <label className="relative block">
                  <span className="sr-only">Find an application</span>
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Find a role or company"
                    className={`${inputClass} h-10 pl-9 text-sm`}
                  />
                </label>
                <div className="flex gap-2">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">Show</span>
                    <select
                      value={filter}
                      onChange={(event) =>
                        setFilter(event.target.value as Filter)
                      }
                      className={`${inputClass} h-9 text-sm`}
                    >
                      {filters.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                      <option value="all">All {jobAds.length}</option>
                    </select>
                  </label>
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">Sort by</span>
                    <select
                      value={sort}
                      onChange={(event) => setSort(event.target.value as Sort)}
                      className={`${inputClass} h-9 text-sm`}
                    >
                      <option value="recent">Newest first</option>
                      <option value="deadline">Closing soonest</option>
                      <option value="match">Best match</option>
                    </select>
                  </label>
                </div>
              </div>
            ) : null}

            <ul className="mt-3 space-y-1">
              {shown.map((item) => {
                const current = item.id === selectedId;
                const left =
                  item.status === "saved" && item.deadline
                    ? relativeDay(item.deadline)
                    : null;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => open(item.id)}
                      aria-current={current ? "true" : undefined}
                      className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                        current
                          ? "bg-surface shadow-[0_1px_2px_rgb(26_22_19/0.06),0_0_0_1px_var(--color-line)]"
                          : "hover:bg-ink/4"
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {item.title || "Untitled role"}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                          <span
                            aria-hidden
                            className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[item.status]}`}
                          />
                          <span className="truncate">
                            {[item.company, left ? `closes ${left}` : ""]
                              .filter(Boolean)
                              .join(" · ") || "No company"}
                          </span>
                        </span>
                      </span>
                      <MatchMeter score={match(item.id)} />
                    </button>
                  </li>
                );
              })}
              {jobAds.length > 0 && shown.length === 0 ? (
                <li className="px-3.5 py-6 text-center text-sm text-ink-muted">
                  Nothing here.
                </li>
              ) : null}
              <li className="pt-3">
                <button
                  type="button"
                  onClick={() => open(GENERIC)}
                  aria-current={!job && !welcome ? "true" : undefined}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                    !job && !welcome
                      ? "bg-surface shadow-[0_1px_2px_rgb(26_22_19/0.06),0_0_0_1px_var(--color-line)]"
                      : "hover:bg-ink/4"
                  }`}
                >
                  <MessageSquare
                    className="size-4 shrink-0 text-ink-muted"
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      Generic letter
                    </span>
                    <span className="block truncate text-xs text-ink-muted">
                      For applications without an ad
                    </span>
                  </span>
                </button>
              </li>
            </ul>
          </nav>

          <div
            ref={detail}
            data-motion="tile"
            data-motion-hide
            className="scroll-mt-20"
          >
            {job ? (
              <>
                <div className="mb-3 lg:hidden">
                  <StatusBadge status={job.status} />
                </div>
                <JobDetail
                  key={job.id}
                  job={job}
                  tab={tab}
                  onTab={setTab}
                  email={email}
                  onEmail={setEmail}
                />
              </>
            ) : welcome ? (
              <section className="rounded-3xl border border-dashed border-ink/20 px-6 py-12 text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-full bg-ink text-paper">
                  <Send className="size-5" aria-hidden />
                </span>
                <h2 className="mt-5 text-xl font-medium tracking-tight">
                  Track every application in one place
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-ink-muted">
                  Paste a job ad: Launchpad compares it with your CV, drafts the
                  letter, keeps the dates, and tells you when to follow up.
                </p>
                <button
                  type="button"
                  className={`${btn.accent} mt-6 h-11 px-5`}
                  onClick={() => setAdding(true)}
                >
                  <Plus className="size-4" aria-hidden />
                  Add your first job ad
                </button>
                <p className="mt-4 text-sm text-ink-muted">
                  No ad yet?{" "}
                  <button
                    type="button"
                    onClick={() => open(GENERIC)}
                    className="font-medium text-ink underline underline-offset-2"
                  >
                    Write a generic letter
                  </button>
                </p>
              </section>
            ) : (
              <GenericDetail />
            )}
          </div>
        </div>
      )}
    </ScreenMotion>
  );
}
