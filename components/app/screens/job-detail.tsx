"use client";

import {
  ArrowRight,
  CalendarPlus,
  Check,
  ExternalLink,
  Mail,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import posthog from "posthog-js";
import { useId, useMemo, useState } from "react";
import {
  applicationEmail,
  EMAILS,
  type EmailKind,
  interviewCalendar,
} from "@/lib/core/application-emails";
import {
  relativeDay,
  shortDate,
  STATUSES,
  WORK_MODE_LABEL,
} from "@/lib/core/applications";
import { atsReport } from "@/lib/core/ats";
import { interviewPrep } from "@/lib/core/interview";
import { can } from "@/lib/core/plans";
import { saveFile } from "@/lib/download";
import { draftCoverLetter } from "@/lib/state/ai";
import {
  logJob,
  removeJob,
  setJobStatus,
  updateJob,
} from "@/lib/state/applications";
import { setAtsTarget, useCvPrefs } from "@/lib/state/cv-prefs";
import { ask } from "@/lib/state/questions";
import { updateAppState, useAppState } from "@/lib/state/store";
import type { JobAd, WorkMode } from "@/lib/state/types";
import { CopyButton } from "../copy-button";
import { ProNote } from "../upgrade";
import { Badge, btn, Disclosure, inputClass, Segmented } from "../ui";
import { Highlighted, LetterEditor } from "./job-parts";

/*
 * One application: where it stands, its dates, how the CV matches, and the
 * work around it: the letter, interview prep, emails, details and the ad.
 */

export type JobTab = "letter" | "prep" | "emails" | "details" | "ad";

const TABS: { value: JobTab; label: string }[] = [
  { value: "letter", label: "Letter" },
  { value: "prep", label: "Interview prep" },
  { value: "emails", label: "Emails" },
  { value: "details", label: "Details" },
  { value: "ad", label: "Job ad" },
];

/** An ISO instant → the value a datetime-local input shows (local time). */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function interviewLabel(iso: string) {
  const date = new Date(iso);
  return `${shortDate(iso)}, ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}

export function JobDetail({
  job,
  tab,
  onTab,
  email,
  onEmail,
}: {
  job: JobAd;
  tab: JobTab;
  onTab: (tab: JobTab) => void;
  email: EmailKind;
  onEmail: (kind: EmailKind) => void;
}) {
  const { profile } = useAppState();
  const { options } = useCvPrefs();
  const router = useRouter();
  const report = useMemo(
    () =>
      atsReport(profile, {
        job: { title: job.title, text: job.text },
        options,
      }),
    [profile, job.title, job.text, options],
  );
  const match = report.categories.find((part) => part.id === "match");
  const facts = [
    job.company,
    job.location,
    job.workMode ? WORK_MODE_LABEL[job.workMode] : "",
    job.salary,
  ].filter(Boolean);

  return (
    <div className="min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl leading-tight font-medium tracking-tight">
            {job.title || "Untitled role"}
          </h2>
          <p className="mt-0.5 text-ink-muted">
            {facts.join(" · ") || "No company yet"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {job.url ? (
            <a
              href={job.url}
              target="_blank"
              rel="noreferrer noopener"
              className={`${btn.ghost} h-9`}
            >
              Posting
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          ) : null}
          <button
            type="button"
            className={btn.icon}
            aria-label={`Delete ${job.title}`}
            onClick={async () => {
              if (!(await ask.deleteJob(job.title, job.company))) return;
              removeJob(job.id);
            }}
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <StatusSteps job={job} />
      <KeyDates job={job} onTab={onTab} />

      {/* How the CV matches this ad, with the way to improve it. */}
      <section aria-labelledby="match-title" className="mt-6">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 id="match-title" className="text-sm text-ink-muted">
            Job match
          </h3>
          <span className="text-lg font-medium tabular-nums">
            {match?.score ?? "–"}
          </span>
          <span className="text-sm text-ink-muted">
            · CV ATS score {report.score} for this job
          </span>
          <button
            type="button"
            className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-accent-strong underline-offset-2 hover:underline"
            onClick={() => {
              setAtsTarget({ kind: "job", id: job.id });
              router.push("/cv");
            }}
          >
            Improve your CV for this job
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </div>
        {match ? (
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/8">
            <div
              className={`h-full rounded-full ${match.score >= 70 ? "bg-success" : match.score >= 40 ? "bg-accent" : "bg-danger/70"}`}
              style={{ width: `${match.score}%` }}
            />
          </div>
        ) : null}
        {report.match ? (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Keywords">
            {report.match.keywords.matched.map((keyword) => (
              <li key={keyword}>
                <Badge tone="success">{keyword}</Badge>
              </li>
            ))}
            {report.match.keywords.missing.map((keyword) => (
              <li key={keyword}>
                <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs text-ink-muted ring-1 ring-ink/15 ring-inset">
                  {keyword}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <div className="-mx-1 mt-8 scrollbar-none overflow-x-auto px-1">
        <Segmented label="Show" value={tab} options={TABS} onChange={onTab} />
      </div>

      <div className="pt-5">
        {tab === "letter" ? (
          <LetterTab job={job} />
        ) : tab === "prep" ? (
          <PrepTab job={job} />
        ) : tab === "emails" ? (
          <EmailsTab job={job} kind={email} onKind={onEmail} />
        ) : tab === "details" ? (
          <DetailsTab job={job} />
        ) : (
          <div className="space-y-3">
            <p className="max-w-2xl leading-7 text-pretty whitespace-pre-line">
              <Highlighted text={job.text} />
            </p>
            <p className="text-xs text-ink-muted">
              Highlighted: the skills Launchpad recognises.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------- status & dates --- */

function StatusSteps({ job }: { job: JobAd }) {
  const order = STATUSES.filter((status) => status.id !== "rejected");
  const reached = order.findIndex((status) => status.id === job.status);
  const rejected = job.status === "rejected";
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      <ol aria-label="Status" className="flex flex-wrap items-center gap-1.5">
        {order.map((status, index) => {
          const done = !rejected && index <= reached;
          const current = status.id === job.status;
          return (
            <li key={status.id} className="flex items-center gap-1.5">
              {index > 0 ? (
                <span
                  aria-hidden
                  className={`h-px w-3 ${done ? "bg-ink" : "bg-ink/15"}`}
                />
              ) : null}
              <button
                type="button"
                aria-current={current ? "step" : undefined}
                onClick={() => setJobStatus(job.id, status.id)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                  current
                    ? "bg-ink text-paper"
                    : done
                      ? "bg-ink/8 text-ink hover:bg-ink/12"
                      : "text-ink-muted ring-1 ring-line hover:text-ink hover:ring-ink/30"
                }`}
              >
                {done && !current ? (
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                ) : null}
                {status.label}
              </button>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        aria-pressed={rejected}
        onClick={() =>
          setJobStatus(
            job.id,
            rejected ? (job.appliedOn ? "applied" : "saved") : "rejected",
          )
        }
        className={`ml-auto inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors ${
          rejected
            ? "bg-danger/10 text-danger"
            : "text-ink-muted hover:bg-ink/5 hover:text-ink"
        }`}
      >
        <X className="size-3.5" aria-hidden />
        {rejected ? "Rejected" : "Mark as rejected"}
      </button>
    </div>
  );
}

function KeyDates({
  job,
  onTab,
}: {
  job: JobAd;
  onTab: (tab: JobTab) => void;
}) {
  const id = useId();
  const deadlineLeft = job.deadline ? relativeDay(job.deadline) : null;
  const items = [
    job.deadline && job.status === "saved"
      ? {
          key: "deadline",
          text: `Closes ${shortDate(job.deadline)} · ${deadlineLeft}`,
          tone:
            deadlineLeft?.startsWith("in") ||
            deadlineLeft === "today" ||
            deadlineLeft === "tomorrow"
              ? "warning"
              : "neutral",
        }
      : null,
    job.appliedOn
      ? {
          key: "applied",
          text: `Applied ${shortDate(job.appliedOn)}`,
          tone: "neutral",
        }
      : null,
  ].filter(Boolean) as {
    key: string;
    text: string;
    tone: "warning" | "neutral";
  }[];

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
      {items.map((item) => (
        <Badge key={item.key} tone={item.tone}>
          {item.text}
        </Badge>
      ))}
      {job.status === "interview" ? (
        job.interviewAt ? (
          <>
            <Badge tone="warning">
              Interview {interviewLabel(job.interviewAt)}
            </Badge>
            <button
              type="button"
              className={`${btn.small} h-7`}
              onClick={() => {
                saveFile(
                  new Blob([interviewCalendar(job)], { type: "text/calendar" }),
                  `interview-${(job.company || "launchpad").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`,
                );
                posthog.capture("interview_calendar_downloaded");
              }}
            >
              <CalendarPlus className="size-3.5" aria-hidden />
              Add to calendar
            </button>
            <button
              type="button"
              className="text-sm text-accent-strong underline-offset-2 hover:underline"
              onClick={() => onTab("prep")}
            >
              Prepare
            </button>
          </>
        ) : (
          <label htmlFor={`${id}-when`} className="flex items-center gap-2">
            <span className="text-ink-muted">When is the interview?</span>
            <input
              id={`${id}-when`}
              type="datetime-local"
              className={`${inputClass} h-8 w-auto px-2.5 text-sm`}
              onChange={(event) =>
                event.target.value &&
                updateJob(job.id, {
                  interviewAt: new Date(event.target.value).toISOString(),
                })
              }
            />
          </label>
        )
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- tabs --- */

function LetterTab({ job }: { job: JobAd }) {
  const { plan, jobAds } = useAppState();
  // Drafting again does not count: the job ad is already tailored.
  const mayTailor =
    job.tailored ||
    can(plan, "tailoring", jobAds.filter((item) => item.tailored).length);
  const [drafting, setDrafting] = useState(false);

  const tailor = async () => {
    // Drafting again replaces the letter, edits included.
    if (job.letter?.trim() && !(await ask.replaceLetter())) return;
    setDrafting(true);
    const letter = await draftCoverLetter(job.id);
    if (letter) {
      updateJob(job.id, { tailored: true, letter });
      posthog.capture("cover_letter_drafted", { draft_type: "tailored" });
    }
    setDrafting(false);
  };

  if (job.letter) {
    return (
      <>
        <LetterEditor
          value={job.letter}
          busy={drafting}
          onChange={(letter) => updateJob(job.id, { letter })}
        />
        <button
          type="button"
          className={`${btn.ghost} mt-2 -ml-3`}
          onClick={tailor}
          disabled={drafting}
        >
          <Sparkles className="size-4" aria-hidden />
          {drafting ? "Drafting…" : "Draft again"}
        </button>
      </>
    );
  }
  if (!mayTailor) {
    return (
      <ProNote title="Tailoring is part of Pro">
        Pro writes a CV and cover letter for this job from your profile, using
        the ad&apos;s words. Your generic CV and letter stay free.
      </ProNote>
    );
  }
  return (
    <div className="rounded-3xl border border-dashed border-ink/20 px-6 py-10 text-center">
      <p className="font-medium">No letter for this job yet</p>
      <p className="mt-1 text-sm text-ink-muted">
        Drafted from your profile, using the ad&apos;s words.
      </p>
      <button
        type="button"
        className={`${btn.accent} mt-5`}
        onClick={tailor}
        disabled={drafting}
      >
        <Sparkles className="size-4" aria-hidden />
        {drafting ? "Tailoring…" : "Tailor the letter"}
      </button>
    </div>
  );
}

function PrepTab({ job }: { job: JobAd }) {
  const { profile } = useAppState();
  const prep = useMemo(() => interviewPrep(profile, job), [profile, job]);
  const id = useId();
  const groups = [
    { kind: "about you", label: "About you" },
    { kind: "technical", label: "Technical" },
    { kind: "behavioural", label: "Behavioural" },
  ] as const;

  return (
    <div className="space-y-8">
      <section aria-labelledby={`${id}-req`}>
        <h3 id={`${id}-req`} className="font-medium">
          What they ask for, and your evidence
        </h3>
        {prep.requirements.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">
            No technical skills recognised in this ad.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {prep.requirements.map((item) => (
              <li key={item.skill} className="flex gap-3 py-2.5 text-sm">
                <span className="w-28 shrink-0 font-medium">{item.skill}</span>
                {item.evidence.length ? (
                  <span className="min-w-0 text-ink-muted">
                    {item.evidence.map((line) => (
                      <span key={line.text} className="block">
                        “{line.text}”
                        <span className="text-ink-muted/70">
                          {" "}
                          · {line.where}
                        </span>
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="text-accent-strong">
                    Not on your CV yet: be ready to say how you would learn it.
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {groups.map((group) => {
        const questions = prep.questions.filter(
          (item) => item.kind === group.kind,
        );
        if (questions.length === 0) return null;
        return (
          <section key={group.kind} aria-label={`${group.label} questions`}>
            <h3 className="font-medium">{group.label} questions</h3>
            <ul className="mt-2 space-y-1">
              {questions.map((question) => (
                <li key={question.text}>
                  <Disclosure
                    summary={<span className="text-ink">{question.text}</span>}
                  >
                    <p className="pl-6 text-sm leading-6 text-ink-muted">
                      {question.hint}
                    </p>
                  </Disclosure>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section aria-labelledby={`${id}-ask`}>
        <h3 id={`${id}-ask`} className="font-medium">
          Questions to ask them
        </h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-muted">
          {prep.askThem.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ul>
      </section>

      <section>
        <label htmlFor={`${id}-notes`} className="font-medium">
          Your prep notes
        </label>
        <textarea
          id={`${id}-notes`}
          rows={6}
          value={job.prepNotes}
          placeholder="Your stories, in a few words each. Names of the interviewers. What to ask."
          onChange={(event) =>
            updateJob(job.id, { prepNotes: event.target.value })
          }
          className={`${inputClass} mt-2 py-2.5 text-sm leading-6`}
        />
      </section>
    </div>
  );
}

function EmailsTab({
  job,
  kind,
  onKind,
}: {
  job: JobAd;
  kind: EmailKind;
  onKind: (kind: EmailKind) => void;
}) {
  const { profile } = useAppState();
  const email = applicationEmail(kind, profile, job);
  const [edited, setEdited] = useState<{ key: string; body: string } | null>(
    null,
  );
  const key = `${job.id}:${kind}`;
  const body = edited?.key === key ? edited.body : email.body;
  const address = job.contact.match(/\S+@\S+\.\S+/)?.[0]?.replace(/[<>]/g, "");
  const sent = job.events.filter((item) => item.kind === "email");

  return (
    <div className="space-y-4">
      <Segmented
        label="Email"
        value={kind}
        options={EMAILS.map((item) => ({ value: item.id, label: item.name }))}
        onChange={onKind}
      />
      <p className="text-sm text-ink-muted">
        {EMAILS.find((item) => item.id === kind)?.when}.
      </p>
      <div>
        <p className="text-sm">
          <span className="text-ink-muted">Subject: </span>
          {email.subject}
        </p>
        <label htmlFor="email-body" className="sr-only">
          Email
        </label>
        <textarea
          id="email-body"
          rows={11}
          value={body}
          onChange={(event) => setEdited({ key, body: event.target.value })}
          className={`${inputClass} mt-2 py-3 text-sm leading-6`}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <CopyButton
          text={`Subject: ${email.subject}\n\n${body}`}
          size="small"
        />
        {address ? (
          <a
            href={`mailto:${address}?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(body)}`}
            className={btn.small}
          >
            <Mail className="size-3.5" aria-hidden />
            Open in email
          </a>
        ) : null}
        <button
          type="button"
          className={`${btn.small} ml-auto`}
          onClick={() => {
            logJob(
              job.id,
              "email",
              `Sent the ${EMAILS.find((item) => item.id === kind)?.name.toLowerCase()} email`,
            );
            posthog.capture("application_email_sent", { kind });
          }}
        >
          <Check className="size-3.5" aria-hidden />
          Mark as sent
        </button>
      </div>
      {!address ? (
        <p className="text-xs text-ink-muted">
          Add the contact&apos;s email under Details to open it in your email
          app.
        </p>
      ) : null}
      {sent.length > 0 ? (
        <p className="text-xs text-ink-muted">
          Sent:{" "}
          {sent
            .map(
              (item) =>
                `${item.text.replace(/^Sent the /, "")} (${shortDate(item.at)})`,
            )
            .join(", ")}
        </p>
      ) : null}
    </div>
  );
}

function DetailsTab({ job }: { job: JobAd }) {
  const id = useId();
  const [note, setNote] = useState("");
  const field = (
    key: keyof Pick<
      JobAd,
      "company" | "title" | "location" | "salary" | "contact" | "url"
    >,
    label: string,
    placeholder = "",
  ) => (
    <label htmlFor={`${id}-${key}`} className="block">
      <span className="text-xs text-ink-muted">{label}</span>
      <input
        id={`${id}-${key}`}
        value={job[key]}
        placeholder={placeholder}
        onChange={(event) => updateJob(job.id, { [key]: event.target.value })}
        className={`${inputClass} mt-1 h-10 text-sm`}
      />
    </label>
  );
  const date = (key: "deadline" | "appliedOn", label: string) => (
    <label htmlFor={`${id}-${key}`} className="block">
      <span className="text-xs text-ink-muted">{label}</span>
      <input
        id={`${id}-${key}`}
        type="date"
        value={job[key] ?? ""}
        onChange={(event) =>
          updateJob(job.id, { [key]: event.target.value || null })
        }
        className={`${inputClass} mt-1 h-10 text-sm`}
      />
    </label>
  );

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("title", "Role")}
        {field("company", "Company")}
        {field("location", "Location", "Berlin")}
        <label htmlFor={`${id}-mode`} className="block">
          <span className="text-xs text-ink-muted">Way of working</span>
          <select
            id={`${id}-mode`}
            value={job.workMode ?? ""}
            onChange={(event) =>
              updateJob(job.id, {
                workMode: (event.target.value || null) as WorkMode | null,
              })
            }
            className={`${inputClass} mt-1 h-10 text-sm`}
          >
            <option value="">Not stated</option>
            {(Object.keys(WORK_MODE_LABEL) as WorkMode[]).map((mode) => (
              <option key={mode} value={mode}>
                {WORK_MODE_LABEL[mode]}
              </option>
            ))}
          </select>
        </label>
        {field("salary", "Salary", "€48,000 a year")}
        {field("contact", "Contact", "Ana Rivera <ana@example.com>")}
        {date("deadline", "Applications close")}
        {date("appliedOn", "Applied on")}
        <label htmlFor={`${id}-interview`} className="block">
          <span className="text-xs text-ink-muted">Interview</span>
          <input
            id={`${id}-interview`}
            type="datetime-local"
            value={toLocalInput(job.interviewAt)}
            onChange={(event) =>
              updateJob(job.id, {
                interviewAt: event.target.value
                  ? new Date(event.target.value).toISOString()
                  : null,
              })
            }
            className={`${inputClass} mt-1 h-10 text-sm`}
          />
        </label>
        {field("url", "Link to the posting", "https://…")}
      </div>

      <div>
        <label htmlFor={`${id}-notes`} className="text-sm font-medium">
          Notes
        </label>
        <textarea
          id={`${id}-notes`}
          rows={4}
          value={job.notes}
          placeholder="Anything worth remembering: who referred you, what the recruiter said…"
          onChange={(event) => updateJob(job.id, { notes: event.target.value })}
          className={`${inputClass} mt-1.5 py-2.5 text-sm leading-6`}
        />
      </div>

      <section aria-labelledby={`${id}-history`}>
        <h3 id={`${id}-history`} className="text-sm font-medium">
          History
        </h3>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            logJob(job.id, "note", note);
            setNote("");
          }}
        >
          <label htmlFor={`${id}-note`} className="sr-only">
            Add to the history
          </label>
          <input
            id={`${id}-note`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Called the recruiter, sent the portfolio…"
            className={`${inputClass} h-10 text-sm`}
          />
          <button
            type="submit"
            className={btn.secondary}
            disabled={!note.trim()}
          >
            Add
          </button>
        </form>
        {job.events.length > 0 ? (
          <ol className="mt-4 space-y-2.5 border-l border-line pl-4">
            {[...job.events].reverse().map((item, index) => (
              <li key={`${item.at}-${index}`} className="relative text-sm">
                <span
                  aria-hidden
                  className={`absolute top-1.5 -left-5.25 size-2.5 rounded-full ring-2 ring-paper ${
                    item.kind === "status"
                      ? "bg-ink"
                      : item.kind === "email"
                        ? "bg-accent"
                        : "bg-ink/25"
                  }`}
                />
                {item.text}
                <span className="text-ink-muted"> · {shortDate(item.at)}</span>
              </li>
            ))}
          </ol>
        ) : null}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------- generic --- */

export function GenericDetail() {
  const { coverLetter } = useAppState();
  const [drafting, setDrafting] = useState(false);

  const draft = async () => {
    if (coverLetter.trim() && !(await ask.replaceLetter())) return;
    setDrafting(true);
    const text = await draftCoverLetter(null);
    if (text) {
      updateAppState((state) => ({ ...state, coverLetter: text }));
      posthog.capture("cover_letter_drafted", { draft_type: "generic" });
    }
    setDrafting(false);
  };

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl leading-tight font-medium tracking-tight">
            Generic letter
          </h2>
          <p className="mt-0.5 text-ink-muted">
            A letter for any job, for applications without an ad.
          </p>
        </div>
        <button
          type="button"
          className={btn.secondary}
          onClick={draft}
          disabled={drafting}
        >
          <Sparkles className="size-4" aria-hidden />
          {drafting ? "Drafting…" : "Draft from my profile"}
        </button>
      </div>
      <div className="mt-6">
        <LetterEditor
          value={coverLetter}
          busy={drafting}
          onChange={(text) =>
            updateAppState((state) => ({ ...state, coverLetter: text }))
          }
        />
      </div>
    </div>
  );
}
