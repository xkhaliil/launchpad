import type {
  ApplicationEvent,
  ApplicationStatus,
  JobAd,
  WorkMode,
} from "@/lib/state/types";

/*
 * The application tracker (plan.md, section 6.4): where each application
 * stands, what the ad says about the job, and what to do next. Pure
 * functions; the screen is components/app/screens/jobs.tsx.
 */

export const STATUSES: {
  id: ApplicationStatus;
  label: string;
  /** What the student does to reach it, for buttons. */
  action: string;
}[] = [
  { id: "saved", label: "Saved", action: "Saved" },
  { id: "applied", label: "Applied", action: "Mark as applied" },
  { id: "interview", label: "Interview", action: "Got an interview" },
  { id: "offer", label: "Offer", action: "Got an offer" },
  { id: "rejected", label: "Rejected", action: "Mark as rejected" },
];

export const STATUS_LABEL = Object.fromEntries(
  STATUSES.map((status) => [status.id, status.label]),
) as Record<ApplicationStatus, string>;

export const WORK_MODE_LABEL: Record<WorkMode, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On site",
};

/**
 * A job title without the gender tag German ads add:
 * "Backend Developer (m/w/d)" → "Backend Developer".
 */
export function cleanTitle(title: string): string {
  return title
    .replace(/\s*\((?:[mwfdxi*]\s*[/|,]\s*)+[mwfdxi*]\)/gi, "")
    .replace(/\s*\((?:all genders|gn\*?|d\/f\/m)\)/gi, "")
    .trim();
}

/** Today as "YYYY-MM-DD", in the student's own time zone. */
export function today(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

/** Whole days from today to `day` (negative: in the past). */
export function daysUntil(day: string, now = new Date()): number {
  const from = Date.parse(`${today(now)}T00:00:00Z`);
  const to = Date.parse(`${day}T00:00:00Z`);
  return Math.round((to - from) / 86400000);
}

/** "today", "tomorrow", "in 5 days", "3 days ago". */
export function relativeDay(day: string, now = new Date()): string {
  const days = daysUntil(day, now);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

/** "12 Dec" or "12 Dec 2027" when not this year. */
export function shortDate(value: string, now = new Date()): string {
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

export function event(
  kind: ApplicationEvent["kind"],
  text: string,
  now = new Date(),
): ApplicationEvent {
  return { at: now.toISOString(), kind, text };
}

/** A new application from a pasted ad: saved, with what the ad says. */
export function newApplication(
  fields: Pick<JobAd, "id" | "company" | "title" | "text"> & Partial<JobAd>,
  now = new Date(),
): JobAd {
  const facts = adFacts(fields.text, now);
  return {
    addedOn: now.toISOString(),
    tailored: false,
    url: facts.url ?? "",
    status: "saved",
    location: facts.location ?? "",
    workMode: facts.workMode ?? null,
    salary: facts.salary ?? "",
    contact: "",
    notes: "",
    prepNotes: "",
    deadline: facts.deadline ?? null,
    appliedOn: null,
    interviewAt: null,
    events: [event("added", "Saved the job ad", now)],
    ...fields,
  };
}

/**
 * Moves an application to `status` and notes it in the history. Applying
 * sets the application date when there is none.
 */
export function withStatus(
  job: JobAd,
  status: ApplicationStatus,
  now = new Date(),
): JobAd {
  if (job.status === status) return job;
  return {
    ...job,
    status,
    appliedOn:
      status !== "saved" && !job.appliedOn && status !== "rejected"
        ? today(now)
        : job.appliedOn,
    events: [
      ...job.events,
      event("status", `Moved to ${STATUS_LABEL[status]}`, now),
    ],
  };
}

/* --------------------------------------------- what the ad tells us --- */

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

function dayFrom(text: string, now: Date): string | null {
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dotted = text.match(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/);
  if (dotted) {
    const [, d, m, y] = dotted;
    if (
      Number(m) >= 1 &&
      Number(m) <= 12 &&
      Number(d) >= 1 &&
      Number(d) <= 31
    ) {
      return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    }
  }
  const words = text.toLowerCase();
  const dayFirst = words.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\.?,?\s*(\d{4})?/,
  );
  const monthFirst = words.match(
    /\b([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})?/,
  );
  for (const [day, name, year] of [
    dayFirst ? [dayFirst[1], dayFirst[2], dayFirst[3]] : null,
    monthFirst ? [monthFirst[2], monthFirst[1], monthFirst[3]] : null,
  ].filter((item): item is string[] => item !== null)) {
    const month = MONTHS.findIndex(
      (full) => full.startsWith(name.slice(0, 3)) && name.length >= 3,
    );
    if (month < 0 || !MONTHS[month].startsWith(name)) continue;
    // No year: the next time that date comes round.
    let y = year ? Number(year) : now.getFullYear();
    const candidate = `${y}-${String(month + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
    if (!year && daysUntil(candidate, now) < 0) y += 1;
    return `${y}-${String(month + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  return null;
}

/**
 * Facts the ad states in words: the way of working, the salary, the
 * location, the closing date and its link. Only what is written there;
 * nothing guessed.
 */
export function adFacts(text: string, now = new Date()) {
  const lower = text.toLowerCase();
  const workMode: WorkMode | undefined = /\bhybrid\b/.test(lower)
    ? "hybrid"
    : /\b(fully remote|100% remote|remote-first|remote first|work from anywhere)\b/.test(
          lower,
        ) || /\bremote\b/.test(lower)
      ? "remote"
      : /\b(on-?site|in the office|in-office)\b/.test(lower)
        ? "onsite"
        : undefined;

  const salaryMatch = text.match(
    /(?:[€$£]\s?\d{2,3}(?:[.,]\d{3}|k)?(?:\s?(?:–|-|to)\s?[€$£]?\s?\d{2,3}(?:[.,]\d{3}|k)?)?(?:\s?(?:k|K))?(?:\s?(?:per|\/|a)\s?(?:year|annum|yr|month|hour))?)|(?:\d{2,3}(?:[.,]\d{3}|k)\s?(?:–|-|to)\s?\d{2,3}(?:[.,]\d{3}|k)\s?(?:€|EUR|USD|GBP|\$|£))/,
  );
  const locationMatch = text.match(
    /^\s*(?:location|standort|place of work|based in)\s*[:\-–]\s*(.{2,60})$/im,
  );
  const deadlineLine = text.match(
    /(?:apply by|apply before|deadline|closing date|applications close|application deadline|bewerbungsfrist)[^\n]{0,8}?[:\s]\s*([^\n]{4,40})/i,
  );
  const url = text.match(/https?:\/\/[^\s<>"')]+/)?.[0];

  return {
    workMode,
    salary: salaryMatch?.[0].trim(),
    location: locationMatch?.[1].trim().replace(/[.;]$/, ""),
    deadline: deadlineLine
      ? (dayFrom(deadlineLine[1], now) ?? undefined)
      : undefined,
    url: url?.replace(/[.,;]$/, ""),
  };
}

/* -------------------------------------------------------- what's next --- */

export type NextStep = {
  jobId: string;
  kind: "apply" | "letter" | "interview" | "schedule" | "follow-up" | "offer";
  text: string;
  /** For ordering: sooner and more serious first. */
  urgency: number;
  when?: string;
};

/** Days after applying before a polite follow-up. */
export const FOLLOW_UP_AFTER = 7;

const name = (job: JobAd) =>
  [cleanTitle(job.title) || "this role", job.company ? `at ${job.company}` : ""]
    .filter(Boolean)
    .join(" ");

/** The few things worth doing next, across every application. */
export function nextSteps(jobs: JobAd[], now = new Date()): NextStep[] {
  const steps: NextStep[] = [];
  for (const job of jobs) {
    if (job.status === "saved") {
      const left = job.deadline ? daysUntil(job.deadline, now) : null;
      if (left !== null && left >= 0 && left <= 14) {
        steps.push({
          jobId: job.id,
          kind: "apply",
          text: `Apply for ${name(job)}: closes ${relativeDay(job.deadline!, now)}`,
          urgency: 100 - left * 5,
          when: job.deadline!,
        });
      } else if (!job.letter?.trim()) {
        steps.push({
          jobId: job.id,
          kind: "letter",
          text: `Write the cover letter for ${name(job)}`,
          urgency: 20,
        });
      }
    }
    if (job.status === "interview" && !job.interviewAt) {
      steps.push({
        jobId: job.id,
        kind: "schedule",
        text: `Add the date of the interview for ${name(job)}`,
        urgency: 75,
      });
    }
    if (job.status === "interview" && job.interviewAt) {
      const day = today(new Date(job.interviewAt));
      const left = daysUntil(day, now);
      if (left >= 0 && left <= 14) {
        steps.push({
          jobId: job.id,
          kind: "interview",
          text: `Prepare for the interview for ${name(job)}, ${relativeDay(day, now)}`,
          urgency: 110 - left * 5,
          when: job.interviewAt,
        });
      }
    }
    if (job.status === "applied" && job.appliedOn) {
      const waited = -daysUntil(job.appliedOn, now);
      const followed = job.events.some(
        (item) =>
          item.kind === "email" && item.at.slice(0, 10) >= job.appliedOn!,
      );
      if (waited >= FOLLOW_UP_AFTER && !followed) {
        steps.push({
          jobId: job.id,
          kind: "follow-up",
          text: `Follow up on ${name(job)}: applied ${waited} days ago`,
          urgency: 40 + Math.min(waited, 30),
        });
      }
    }
    if (job.status === "offer") {
      steps.push({
        jobId: job.id,
        kind: "offer",
        text: `Reply to the offer for ${name(job)}`,
        urgency: 90,
      });
    }
  }
  return steps.sort((a, b) => b.urgency - a.urgency);
}
