import { linkedinFromTemplates } from "@/lib/ai/mock";
import { inventedNumbers, profileFacts } from "@/lib/core/ai-facts";
import { WORD_LIMIT } from "@/lib/core/cover-letter";
import type { Profile } from "@/lib/core/types";
import type { LetterJob } from "@/lib/server/ai/writer";
import type { LinkedinAiTexts } from "@/lib/state/types";

/*
 * The checks behind each eval case: plain code, no model grading another
 * model. Each mirrors a rule in the prompts (lib/core/ai-prompts.ts).
 */

export type Check = { name: string; pass: boolean; detail?: string };

/** Phrases the prompts forbid. */
export const CLICHES = [
  "i am writing to apply",
  "passionate",
  "hard-working",
  "team player",
  "fast learner",
  "think outside the box",
  "to whom it may concern",
  "results-driven",
  "guru",
  "ninja",
];

function normalise(text: string): string {
  return text.toLowerCase().replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();
}

function words(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function clichesIn(text: string): string[] {
  const lower = text.toLowerCase();
  return CLICHES.filter((phrase) => lower.includes(phrase));
}

/** Same value, ignoring case, spacing and a trailing "(m/f/d)"-style tag. */
export function sameValue(actual: string, expected: string): boolean {
  const clean = (value: string) =>
    normalise(value).replace(/\s*\((m\/f\/d|m\/w\/d|f\/m\/x)\)$/, "");
  return clean(actual) === clean(expected);
}

export function gradeJobAd(
  actual: { company: string; title: string },
  expected: { company: string; title: string },
): Check[] {
  return [
    {
      name: "company",
      pass: sameValue(actual.company, expected.company),
      detail: `${actual.company} (expected ${expected.company})`,
    },
    {
      name: "title",
      pass: sameValue(actual.title, expected.title),
      detail: `${actual.title} (expected ${expected.title})`,
    },
  ];
}

export function gradeLetter(
  letter: string,
  profile: Profile,
  job: LetterJob | undefined,
  byAi: boolean,
): Check[] {
  // The app adds "Kind regards, <name>": grade the body only.
  const body = letter.replace(/\n\nKind regards,\n[^\n]*$/, "").trim();
  const count = words(body);
  const opening = job
    ? `dear hiring team at ${normalise(job.company)}`
    : "dear hiring team at [add: company]";
  const sources = [profileFacts(profile), job?.company, job?.title, job?.text]
    .filter(Boolean)
    .join("\n");
  const invented = inventedNumbers(body, sources);
  const cliches = clichesIn(body);
  return [
    { name: "written by the AI", pass: byAi },
    {
      name: "length",
      pass: count >= WORD_LIMIT - 100 && count <= WORD_LIMIT + 50,
      detail: `${count} words`,
    },
    {
      name: "opening",
      pass: normalise(body).startsWith(opening),
      detail: body.split("\n")[0]?.slice(0, 80),
    },
    {
      name: "no invented numbers",
      pass: invented.length === 0,
      detail: invented.join(", ") || undefined,
    },
    {
      name: "no clichés",
      pass: cliches.length === 0,
      detail: cliches.join(", ") || undefined,
    },
  ];
}

export function gradeLinkedin(
  texts: LinkedinAiTexts,
  profile: Profile,
): Check[] {
  const all = [
    texts.headline,
    texts.about,
    ...texts.experience.map((item) => item.text),
  ].join("\n");
  const invented = inventedNumbers(all, profileFacts(profile));
  const cliches = clichesIn(all);
  const templates = linkedinFromTemplates(profile).experience;
  const roleWords = normalise(profile.targetRole)
    .split(/[\s-]+/)
    .filter((word) => word.length > 3);
  return [
    {
      name: "headline length",
      pass: texts.headline.trim().length > 0 && texts.headline.length <= 220,
      detail: `${texts.headline.length} characters`,
    },
    {
      name: "headline names the target role",
      pass: roleWords.every((word) => normalise(texts.headline).includes(word)),
      detail: texts.headline,
    },
    {
      name: "about length",
      pass: texts.about.length >= 300 && texts.about.length <= 2_600,
      detail: `${texts.about.length} characters`,
    },
    {
      // The writer keeps the template's text for any experience the AI
      // skipped: each one must have been rewritten.
      name: "every experience rewritten",
      pass: texts.experience.every(
        (item, index) => item.text !== templates[index]?.text,
      ),
    },
    {
      name: "no invented numbers",
      pass: invented.length === 0,
      detail: invented.join(", ") || undefined,
    },
    {
      name: "no clichés",
      pass: cliches.length === 0,
      detail: cliches.join(", ") || undefined,
    },
  ];
}
