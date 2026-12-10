import * as z from "zod";
import {
  draftRepoFromEvidence,
  jobAdFromText,
  letterFromTemplates,
  linkedinFromTemplates,
  TEMPLATES,
} from "@/lib/ai/mock";
import type { JobAdDetails } from "@/lib/ai/provider";
import {
  factsFingerprint,
  inventedNumbers,
  profileFacts,
} from "@/lib/core/ai-facts";
import {
  CV_SYSTEM_PROMPT,
  JOB_AD_SYSTEM_PROMPT,
  LETTER_SYSTEM_PROMPT,
  letterMessage,
  LINKEDIN_SYSTEM_PROMPT,
  linkedinMessage,
  numbersFeedback,
  REPO_OUTPUT_FORMAT,
} from "@/lib/core/ai-prompts";
import { buildRepoMessage, REPO_SYSTEM_PROMPT } from "@/lib/core/github/prompt";
import { type CvImport, cvFromText, groundImport } from "@/lib/core/cv-import";
import type { Evidence, RepoDraft } from "@/lib/core/github/types";
import type { Profile } from "@/lib/core/types";
import type { LinkedinAiTexts } from "@/lib/state/types";
import {
  AiUnavailable,
  chat,
  type ChatProvider,
  type ChatRequest,
  type ChatResult,
  parseJsonObject,
} from "./chat";
import type { AiObservabilityContext } from "./observability";

/*
 * The writing tasks, on the server. Each asks the student's AI (the
 * providers from keys.ts: their own key, or Launchpad's free AI), checks
 * the answer, and falls back to the templates in lib/ai/mock.ts when no AI
 * is set up or none gives a usable answer.
 */

export type Drafted<T> = {
  value: T;
  /** Who wrote it: "Groq · openai/gpt-oss-120b", or "Templates". */
  source: string;
  /** An AI is set up but did not answer: the templates wrote this. */
  fellBack: boolean;
  /** It did not answer because the key was refused. */
  keyRefused?: boolean;
};

async function orTemplates<T>(
  task: string,
  providers: ChatProvider[],
  write: () => Promise<{ value: T; source: string }>,
  templates: () => T,
): Promise<Drafted<T>> {
  if (providers.length === 0) {
    return { value: templates(), source: TEMPLATES, fellBack: false };
  }
  try {
    return { ...(await write()), fellBack: false };
  } catch (error) {
    console.warn(
      `AI ${task}: templates used instead.`,
      error instanceof Error ? error.message : error,
    );
    return {
      value: templates(),
      source: TEMPLATES,
      fellBack: true,
      keyRefused: error instanceof AiUnavailable && error.keyRefused,
    };
  }
}

/**
 * Asks, and asks once more when the answer used numbers that are not in
 * its sources. A second invention fails the task.
 */
async function writeFactual(
  request: ChatRequest,
  sources: string,
  providers: ChatProvider[],
): Promise<ChatResult> {
  const first = await chat(request, providers);
  const invented = inventedNumbers(first.text, sources);
  if (invented.length === 0) return first;
  const second = await chat(
    { ...request, user: request.user + numbersFeedback(invented) },
    providers,
  );
  const again = inventedNumbers(second.text, sources);
  if (again.length > 0) {
    throw new AiUnavailable(`Invented numbers: ${again.join(", ")}`);
  }
  return second;
}

/* -------------------------------------------------------- cover letter --- */

export type LetterJob = {
  company: string;
  title: string;
  keywords: string[];
  text: string;
};

/** Removes fences, quotes and any sign-off: the app signs the letter. */
export function cleanLetter(text: string): string {
  const lines = text
    .replace(/^```\w*\n?|\n?```$/g, "")
    .trim()
    .split("\n");
  const signOff = lines.findIndex((line) =>
    /^\s*(kind regards|best regards|warm regards|regards|sincerely|yours (sincerely|faithfully)|best wishes)\b/i.test(
      line,
    ),
  );
  return (signOff > 0 ? lines.slice(0, signOff) : lines)
    .join("\n")
    .trim()
    .replace(/^"|"$/g, "");
}

export function draftLetter(
  profile: Profile,
  job: LetterJob | undefined,
  providers: ChatProvider[],
  observability?: AiObservabilityContext,
): Promise<Drafted<string>> {
  const facts = profileFacts(profile);
  return orTemplates(
    "cover letter",
    providers,
    async () => {
      const result = await writeFactual(
        {
          system: LETTER_SYSTEM_PROMPT,
          user: letterMessage({ facts, targetRole: profile.targetRole, job }),
          maxTokens: 1800,
          timeoutMs: 90_000,
          observability,
        },
        [facts, job?.company, job?.title, job?.text].join("\n"),
        providers,
      );
      const body = cleanLetter(result.text);
      if (body.split(/\s+/).length < 60) {
        throw new AiUnavailable("The letter came back too short.");
      }
      return {
        value: `${body}\n\nKind regards,\n${profile.fullName}`,
        source: result.source,
      };
    },
    () =>
      letterFromTemplates({
        profile,
        company: job?.company,
        role: job?.title,
        keywords: job?.keywords,
      }),
  );
}

/* ------------------------------------------------------------ LinkedIn --- */

/** The shape asked for; the checks in linkedinAnswer come after. */
const linkedinShape = z.object({
  headline: z.string(),
  about: z.string(),
  experience: z.array(z.string()),
});

const linkedinAnswer = z.object({
  headline: z.string().trim().min(1).max(220),
  about: z.string().trim().min(1).max(2600),
  experience: z.array(z.string()).default([]),
});

/**
 * LinkedIn's headline, about and experience texts. There is no template
 * fallback here: the screen already shows template texts, so a failure is
 * reported instead.
 */
export async function writeLinkedin(
  profile: Profile,
  providers: ChatProvider[],
  observability?: AiObservabilityContext,
): Promise<LinkedinAiTexts> {
  const facts = profileFacts(profile);
  const base = linkedinFromTemplates(profile);
  const result = await writeFactual(
    {
      system: LINKEDIN_SYSTEM_PROMPT,
      user: linkedinMessage(facts, profile.experiences.length),
      shape: linkedinShape,
      maxTokens: 3000,
      timeoutMs: 90_000,
      observability,
    },
    facts,
    providers,
  );
  const answer = linkedinAnswer.parse(parseJsonObject(result.text));
  return {
    headline: answer.headline,
    about: answer.about,
    experience: base.experience.map((item, index) => ({
      title: item.title,
      text: answer.experience[index]?.trim() || item.text,
    })),
    fingerprint: factsFingerprint(profile),
    at: new Date().toISOString(),
    source: result.source,
  };
}

/* -------------------------------------------------------------- job ads --- */

const jobAdShape = z.object({
  company: z.string().nullable(),
  title: z.string().nullable(),
});

const jobAdAnswer = z.object({
  company: z.string().nullish(),
  title: z.string().nullish(),
});

/** True when every word of `value` is in `text`: copied, not invented. */
function copiedFrom(value: string, text: string): boolean {
  const haystack = text.toLowerCase();
  return value
    .toLowerCase()
    .split(/[^\p{L}\p{N}+#.]+/u)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export function readJobAd(
  text: string,
  providers: ChatProvider[],
  observability?: AiObservabilityContext,
): Promise<Drafted<JobAdDetails>> {
  const fallback = jobAdFromText(text);
  return orTemplates(
    "job ad",
    providers,
    async () => {
      const result = await chat(
        {
          system: JOB_AD_SYSTEM_PROMPT,
          user: text.slice(0, 8000),
          size: "small",
          shape: jobAdShape,
          maxTokens: 800,
          timeoutMs: 45_000,
          observability,
        },
        providers,
      );
      const answer = jobAdAnswer.parse(parseJsonObject(result.text));
      const pick = (value: string | null | undefined, otherwise: string) => {
        const clean = value?.trim();
        return clean && clean.length <= 120 && copiedFrom(clean, text)
          ? clean
          : otherwise;
      };
      return {
        value: {
          company: pick(answer.company, fallback.company),
          title: pick(answer.title, fallback.title),
        },
        source: result.source,
      };
    },
    () => fallback,
  );
}

/* ------------------------------------------------------------------ CVs --- */

const maybe = z.string().nullable();

/** What the AI is asked for (strict, for providers that enforce shapes). */
const cvShape = z.object({
  fullName: maybe,
  headline: maybe,
  email: maybe,
  phone: maybe,
  location: maybe,
  links: z.object({ linkedin: maybe, github: maybe, website: maybe }),
  summary: maybe,
  experiences: z.array(
    z.object({
      title: z.string(),
      company: z.string(),
      location: maybe,
      start: maybe,
      end: maybe,
      bullets: z.array(z.string()),
    }),
  ),
  educations: z.array(
    z.object({
      school: z.string(),
      degree: maybe,
      field: maybe,
      start: maybe,
      end: maybe,
      grade: maybe,
    }),
  ),
  projects: z.array(
    z.object({
      name: z.string(),
      description: maybe,
      tech: z.array(z.string()),
      url: maybe,
      bullets: z.array(z.string()),
    }),
  ),
  skills: z.array(z.string()),
  languages: z.array(z.object({ name: z.string(), level: maybe })),
  certifications: z.array(
    z.object({ name: z.string(), issuer: maybe, date: maybe }),
  ),
});

/** How the answer is read: forgiving, a missing part is simply empty. */
const loose = z.string().nullish().catch(null);
const words = z.array(z.string().catch("")).catch([]).default([]);
const many = <T extends z.ZodType>(item: T) =>
  z.array(item).catch([]).default([]);
const cvAnswer = z.object({
  fullName: loose,
  headline: loose,
  email: loose,
  phone: loose,
  location: loose,
  links: z
    .object({ linkedin: loose, github: loose, website: loose })
    .partial()
    .catch({})
    .default({}),
  summary: loose,
  experiences: many(
    z.object({
      title: z.string().catch(""),
      company: z.string().catch(""),
      location: loose,
      start: loose,
      end: loose,
      bullets: words,
    }),
  ),
  educations: many(
    z.object({
      school: z.string().catch(""),
      degree: loose,
      field: loose,
      start: loose,
      end: loose,
      grade: loose,
    }),
  ),
  projects: many(
    z.object({
      name: z.string().catch(""),
      description: loose,
      tech: words,
      url: loose,
      bullets: words,
    }),
  ),
  skills: words,
  languages: many(z.object({ name: z.string().catch(""), level: loose })),
  certifications: many(
    z.object({ name: z.string().catch(""), issuer: loose, date: loose }),
  ),
});

/**
 * A CV's text sorted into profile fields. Everything is then checked
 * against the text (groundImport): what the CV does not say is dropped.
 * Without AI, the contact details, summary and skills are still read.
 */
export function readCv(
  text: string,
  providers: ChatProvider[],
  observability?: AiObservabilityContext,
): Promise<Drafted<CvImport>> {
  return orTemplates(
    "CV",
    providers,
    async () => {
      const result = await chat(
        {
          system: CV_SYSTEM_PROMPT,
          user: text.slice(0, 12_000),
          size: "large",
          shape: cvShape,
          maxTokens: 3500,
          timeoutMs: 75_000,
          observability,
        },
        providers,
      );
      const answer = cvAnswer.parse(parseJsonObject(result.text));
      const s = (value: string | null | undefined) => value ?? "";
      const raw: CvImport = {
        fullName: s(answer.fullName),
        headline: s(answer.headline),
        email: s(answer.email),
        phone: s(answer.phone),
        location: s(answer.location),
        links: {
          linkedin: s(answer.links.linkedin),
          github: s(answer.links.github),
          website: s(answer.links.website),
        },
        summary: s(answer.summary),
        experiences: answer.experiences.map((item) => ({
          title: item.title,
          company: item.company,
          location: s(item.location),
          start: s(item.start),
          // Not stated stays unknown; only "present" means current.
          end: s(item.end),
          bullets: item.bullets,
        })),
        educations: answer.educations.map((item) => ({
          school: item.school,
          degree: s(item.degree),
          field: s(item.field),
          start: s(item.start),
          end: s(item.end),
          grade: s(item.grade),
        })),
        projects: answer.projects.map((item) => ({
          name: item.name,
          description: s(item.description),
          tech: item.tech,
          ...(item.url
            ? /github\.com/i.test(item.url)
              ? { repoUrl: item.url }
              : { liveUrl: item.url }
            : {}),
          bullets: item.bullets,
        })),
        skills: answer.skills,
        languages: answer.languages.map((item) => ({
          name: item.name,
          level: s(item.level),
        })),
        certifications: answer.certifications.map((item) => ({
          name: item.name,
          issuer: s(item.issuer),
          date: s(item.date),
        })),
      };
      return { value: groundImport(raw, text), source: result.source };
    },
    () => cvFromText(text),
  );
}

/* ---------------------------------------------------------------- repos --- */

const repoShape = z.object({
  description: z.string(),
  topics: z.array(z.string()),
  readme: z.string(),
  confidence: z.enum(["high", "medium", "low"]),
  reasoning: z.string(),
  unknowns: z.array(z.string()),
});

const repoAnswer = z.object({
  description: z.string(),
  topics: z.array(z.string()).default([]),
  readme: z.string(),
  confidence: z.enum(["high", "medium", "low"]).catch("low"),
  reasoning: z.string().default(""),
  unknowns: z.array(z.string()).default([]),
});

/** Added to the repo message when the existing README is kept. */
const KEEP_README = `## The README stays

This repository already has a README, and it will be kept as it is. Set "readme" to an empty string. Write only the description and topics, using the README above as evidence.`;

/**
 * gitms's prompt and evidence rule; checked again by validateDraft().
 * With `keepReadme` only the description and topics are proposed: the
 * README on GitHub is left as it is (an empty "readme" means exactly that).
 */
export function draftRepo(
  evidence: Evidence,
  hint: string | undefined,
  providers: ChatProvider[],
  observability?: AiObservabilityContext,
  { keepReadme = false }: { keepReadme?: boolean } = {},
): Promise<Drafted<RepoDraft>> {
  const keep = (draft: RepoDraft): RepoDraft =>
    keepReadme ? { ...draft, readme: "" } : draft;
  return orTemplates(
    "repo draft",
    providers,
    async () => {
      const message = keepReadme
        ? `${buildRepoMessage(evidence, hint)}\n\n${KEEP_README}`
        : buildRepoMessage(evidence, hint);
      const result = await writeFactual(
        {
          system: `${REPO_SYSTEM_PROMPT}\n\n${REPO_OUTPUT_FORMAT}`,
          user: message,
          shape: repoShape,
          maxTokens: 6000,
          timeoutMs: 150_000,
          observability,
        },
        message,
        providers,
      );
      const answer = repoAnswer.parse(parseJsonObject(result.text));
      // Like the templates: the profile's live URL only when GitHub has none.
      const homepage = evidence.repo.homepage
        ? undefined
        : evidence.profileProject?.liveUrl;
      return {
        value: keep({ ...answer, ...(homepage ? { homepage } : {}) }),
        source: result.source,
      };
    },
    () => keep(draftRepoFromEvidence(evidence, hint)),
  );
}
