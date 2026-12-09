import * as z from "zod";
import { BANNER_DESIGNS } from "@/lib/linkedin/banner";
import { LINKEDIN_FIELDS, WEBSITE_TEMPLATES } from "@/lib/state/catalog";

/*
 * What the browser may send when it saves. Everything is checked here before
 * it reaches the database: shapes, lengths and list sizes.
 */

const text = (max: number) => z.string().max(max);
const short = text(300);
const list = <T extends z.ZodType>(item: T, max = 50) => z.array(item).max(max);
const bullets = list(text(1000), 30);
/** A calendar day, "YYYY-MM-DD". */
const day = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);

/** An application's history (job_ads.events). */
export const applicationEventsSchema = list(
  z.object({
    at: z.iso.datetime({ offset: true }),
    kind: z.enum(["added", "status", "note", "email"]),
    text: text(1000),
  }),
  200,
);
const month = text(20);

const experience = z.object({
  id: text(64),
  company: short,
  title: short,
  location: short,
  start: month,
  end: month.nullable(),
  bullets,
});

const project = z.object({
  id: text(64),
  name: short,
  description: text(1000),
  tech: list(text(80), 40),
  repoUrl: text(500).optional(),
  liveUrl: text(500).optional(),
  bullets,
});

const education = z.object({
  id: text(64),
  school: short,
  degree: short,
  field: short,
  start: month,
  end: month.nullable(),
  grade: text(40).optional(),
});

export const profileSchema = z.object({
  fullName: short,
  headline: short,
  summary: text(4000),
  location: short,
  email: text(320),
  phone: text(60),
  links: z.object({
    github: text(500).optional(),
    linkedin: text(500).optional(),
    website: text(500).optional(),
  }),
  targetRole: short,
  experienceLevel: z.enum(["student", "graduate", "junior"]),
  experiences: list(experience),
  projects: list(project),
  educations: list(education, 20),
  skills: list(
    z.object({
      name: text(80),
      category: z.enum(["language", "framework", "tool", "cloud", "other"]),
    }),
    100,
  ),
  languages: list(z.object({ name: text(80), level: text(40) }), 20),
  certifications: list(
    z.object({ id: text(64), name: short, issuer: short, date: month }),
  ),
});

const platformValues = z
  .object({
    fullName: short.optional(),
    headline: short.optional(),
    location: short.optional(),
    email: text(320).optional(),
  })
  .partial();

export const patchSchema = z
  .object({
    onboarded: z.boolean(),
    profile: profileSchema,
    sources: z.object({ linkedin: platformValues, github: platformValues }),
    linkedin: z.object({
      done: list(z.enum(LINKEDIN_FIELDS), 10),
      banner: z
        .number()
        .int()
        .min(0)
        .max(BANNER_DESIGNS.length - 1),
      colour: z.string().regex(/^#[0-9a-f]{6}$/i),
    }),
    coverLetter: text(20000),
    jobAds: list(
      z.object({
        id: text(64),
        company: short,
        title: short,
        text: text(20000),
        addedOn: text(40),
        tailored: z.boolean(),
        letter: text(20000).optional(),
        url: text(2000),
        status: z.enum(["saved", "applied", "interview", "offer", "rejected"]),
        location: short,
        workMode: z.enum(["remote", "hybrid", "onsite"]).nullable(),
        salary: short,
        contact: short,
        notes: text(10000),
        prepNotes: text(10000),
        deadline: day.nullable(),
        appliedOn: day.nullable(),
        interviewAt: z.iso.datetime({ offset: true }).nullable(),
        events: applicationEventsSchema,
      }),
      100,
    ),
    website: z.object({
      template: z.enum(
        WEBSITE_TEMPLATES.map((t) => t.id) as [string, ...string[]],
      ),
      colour: z.string().regex(/^#[0-9a-f]{6}$/i),
      subdomain: text(40),
      published: z.boolean(),
    }),
    nonEu: z.boolean(),
  })
  .partial()
  .strict();

/** LinkedIn texts an AI wrote, as stored (checked when read back). */
export const linkedinAiSchema = z.object({
  headline: z.string(),
  about: z.string(),
  experience: z.array(z.object({ title: z.string(), text: z.string() })),
  fingerprint: z.string(),
  at: z.string(),
  source: z.string(),
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Keeps a browser-made id when it is a UUID; otherwise makes a new one. */
export function uuidOr(id: string): string {
  return UUID.test(id) ? id.toLowerCase() : crypto.randomUUID();
}
