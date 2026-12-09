import type { JobAd } from "@/lib/state/types";
import { cleanTitle } from "./applications";
import type { Profile } from "./types";

/*
 * Short emails an application needs, from the student's details and the
 * application's. What only the student knows stays an [ADD: …] to fill in,
 * as everywhere in Launchpad.
 */

export type EmailKind = "follow-up" | "thank-you" | "withdraw";

export const EMAILS: { id: EmailKind; name: string; when: string }[] = [
  {
    id: "follow-up",
    name: "Follow-up",
    when: "A week after applying, with no reply",
  },
  { id: "thank-you", name: "Thank you", when: "The day of the interview" },
  { id: "withdraw", name: "Withdraw", when: "When you accept another offer" },
];

/** "Ms Rivera" from "Ana Rivera <ana@acme.com>"; else a neutral greeting. */
function greeting(contact: string): string {
  const name = contact.replace(/<[^>]*>|\S+@\S+/g, "").trim();
  return name ? `Dear ${name}` : "Dear Hiring Team";
}

function day(value: string | null): string {
  if (!value) return "[ADD: the date]";
  return new Date(
    value.length === 10 ? `${value}T12:00:00` : value,
  ).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}

export function applicationEmail(
  kind: EmailKind,
  profile: Profile,
  job: JobAd,
): { subject: string; body: string } {
  const role = cleanTitle(job.title) || "[ADD: the role]";
  const company = job.company.trim() || "[ADD: the company]";
  const sign = `Kind regards,\n${profile.fullName}${profile.phone ? `\n${profile.phone}` : ""}`;
  const hello = `${greeting(job.contact)},`;

  if (kind === "follow-up") {
    return {
      subject: `Following up: ${role} application`,
      body: `${hello}

I applied for the ${role} position at ${company} on ${day(job.appliedOn)} and wanted to check in on the timeline.

I am still very interested in the role, in particular [ADD: one thing about the team or product that drew you to it]. If it helps, I am happy to send anything else you need.

${sign}`,
    };
  }
  if (kind === "thank-you") {
    return {
      subject: `Thank you: ${role} interview`,
      body: `${hello}

Thank you for taking the time to talk with me${job.interviewAt ? ` on ${day(job.interviewAt)}` : ""} about the ${role} role. I enjoyed hearing about [ADD: something specific from the conversation].

Our talk made me even more interested in joining ${company}. [ADD: one sentence linking your experience to what they need.]

${sign}`,
    };
  }
  return {
    subject: `${role} application`,
    body: `${hello}

Thank you for considering me for the ${role} role at ${company}. I have accepted another offer, so I would like to withdraw my application.

I appreciated the time you spent with me, and I hope our paths cross again.

${sign}`,
  };
}

/* ------------------------------------------------------------ calendar --- */

const stamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

const escape = (text: string) =>
  text
    .replace(/\\/g, "\\\\")
    .replace(/[,;]/g, (c) => `\\${c}`)
    .replace(/\n/g, "\\n");

/** An .ics calendar event for an interview: an hour, starting `interviewAt`. */
export function interviewCalendar(job: JobAd, now = new Date()): string {
  if (!job.interviewAt) throw new Error("No interview time");
  const start = new Date(job.interviewAt);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const title = `Interview: ${cleanTitle(job.title) || "role"}${job.company ? ` at ${job.company}` : ""}`;
  const details = [
    job.contact ? `Contact: ${job.contact}` : "",
    job.url ? `Posting: ${job.url}` : "",
    "Prepared with Launchpad.",
  ]
    .filter(Boolean)
    .join("\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Launchpad//Applications//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${job.id}-interview@launchpad`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(title)}`,
    `DESCRIPTION:${escape(details)}`,
    ...(job.location ? [`LOCATION:${escape(job.location)}`] : []),
    ...(job.url ? [`URL:${job.url}`] : []),
    "BEGIN:VALARM",
    "TRIGGER:-PT1H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escape(title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
