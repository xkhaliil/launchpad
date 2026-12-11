import { withoutBlankEntries } from "./entries";
import {
  cvPlainText,
  type CvOptions,
  defaultCvOptions,
  type ParsedCv,
  readCv,
  visibleSections,
} from "./cv-layout";
import {
  extractKeywords,
  extractSoftSkills,
  type KeywordMatch,
  matchKeywords,
} from "./keywords";
import type { Profile, Severity } from "./types";

/*
 * The ATS check (plan.md, section 6.2): how well applicant tracking systems
 * and the recruiters behind them will read this CV. Rules only, no AI: the
 * same CV always gets the same score, and every point lost names its cause.
 *
 * Four parts: Essentials (contact details and sections), Content (bullets
 * and summary), Format (dates, length, and whether the text reads back), and
 * Job match when a job ad is given (keywords, title, soft skills). Checks
 * give partial credit, so fixing half the bullets earns half the points.
 */

export type AtsCategoryId = "essentials" | "content" | "format" | "match";

export const ATS_CATEGORIES: Record<
  AtsCategoryId,
  { label: string; note: string }
> = {
  essentials: {
    label: "Essentials",
    note: "Contact details and the sections every ATS looks for",
  },
  content: { label: "Content", note: "How your bullets and summary read" },
  format: {
    label: "Format",
    note: "Dates, length, and whether software reads the text back",
  },
  match: { label: "Job match", note: "The ad's keywords and title" },
};

/** Share of the score per part, without and with a job ad. */
const CATEGORY_WEIGHT: Record<
  "general" | "job",
  Partial<Record<AtsCategoryId, number>>
> = {
  general: { essentials: 30, content: 45, format: 25 },
  job: { essentials: 20, content: 30, format: 15, match: 35 },
};

const WEIGHT: Record<Severity, number> = { high: 20, medium: 12, low: 6 };

export type CvCheck = {
  id: string;
  category: AtsCategoryId;
  label: string;
  passed: boolean;
  severity: Severity;
  /** 0 to 1: the share of this check's points earned. */
  ratio: number;
  /** What to do about it. Only set when the check failed. */
  fix?: string;
  /** The bullets or words concerned. */
  items?: string[];
};

export type CvReport = { score: number; checks: CvCheck[] };

export type AtsJob = { title: string; text: string };

export type AtsReport = CvReport & {
  verdict: "excellent" | "good" | "fair" | "weak";
  categories: {
    id: AtsCategoryId;
    label: string;
    note: string;
    /** 0 to 100 within the part. */
    score: number;
    points: number;
    max: number;
  }[];
  match: {
    keywords: KeywordMatch;
    soft: { matched: string[]; missing: string[] };
    title: boolean;
  } | null;
  stats: {
    words: number;
    bullets: number;
    withVerb: number;
    withResult: number;
  };
  parsed: ParsedCv;
  /** Problems per bullet (by its text), to mark them on the page. */
  marks: Record<string, string[]>;
};

/** Verbs a CV bullet can start with. Lowercase, compared case-insensitively. */
export const ACTION_VERBS = new Set([
  "achieved",
  "added",
  "analysed",
  "analyzed",
  "architected",
  "automated",
  "benchmarked",
  "built",
  "championed",
  "collaborated",
  "configured",
  "contributed",
  "coordinated",
  "created",
  "cut",
  "debugged",
  "delivered",
  "deployed",
  "designed",
  "developed",
  "documented",
  "drove",
  "enabled",
  "engineered",
  "established",
  "evaluated",
  "extended",
  "fixed",
  "graded",
  "grew",
  "guided",
  "hosted",
  "identified",
  "implemented",
  "improved",
  "increased",
  "integrated",
  "introduced",
  "launched",
  "led",
  "maintained",
  "managed",
  "mentored",
  "migrated",
  "modelled",
  "modeled",
  "monitored",
  "optimised",
  "optimized",
  "organised",
  "organized",
  "owned",
  "planned",
  "presented",
  "profiled",
  "prototyped",
  "published",
  "ran",
  "rebuilt",
  "reduced",
  "refactored",
  "released",
  "replaced",
  "researched",
  "resolved",
  "reviewed",
  "rewrote",
  "scaled",
  "secured",
  "shipped",
  "simplified",
  "solved",
  "streamlined",
  "supported",
  "taught",
  "tested",
  "trained",
  "translated",
  "tutored",
  "upgraded",
  "visualised",
  "visualized",
  "won",
  "wrote",
]);

/** Phrases that hide what was done ("responsible for" says nothing). */
export const WEAK_PHRASES = [
  "responsible for",
  "in charge of",
  "worked on",
  "helped with",
  "helped to",
  "assisted with",
  "assisted in",
  "involved in",
  "tasked with",
  "duties included",
  "participated in",
  "various",
  "etc",
];

/** Words recruiters skim past: claims, not evidence. */
export const CLICHES = [
  "team player",
  "hard-working",
  "hardworking",
  "go-getter",
  "self-starter",
  "results-driven",
  "results-oriented",
  "detail-oriented",
  "think outside the box",
  "synergy",
  "motivated individual",
  "highly motivated",
  "passionate about",
  "best of breed",
  "rockstar",
  "ninja",
];

const DATE = /^\d{4}-(0[1-9]|1[0-2])$/;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const BULLET_MIN = 35;
const BULLET_MAX = 220;

/** Every bullet on the CV: experience first, then projects. */
export function allBullets(profile: Profile): string[] {
  return [
    ...profile.experiences.flatMap((item) => item.bullets),
    ...profile.projects.flatMap((item) => item.bullets),
  ].filter((bullet) => bullet.trim() !== "");
}

function firstWord(text: string): string {
  return (
    text
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase()
      .replace(/[^a-z]/g, "") ?? ""
  );
}

/** Irregular past tenses a bullet can open with ("Stood up a dashboard"). */
const IRREGULAR_PAST = new Set([
  "began",
  "bought",
  "brought",
  "chose",
  "did",
  "drew",
  "fed",
  "found",
  "gave",
  "got",
  "held",
  "kept",
  "made",
  "met",
  "oversaw",
  "put",
  "rode",
  "saw",
  "set",
  "shot",
  "sold",
  "sent",
  "spoke",
  "spent",
  "split",
  "spun",
  "stood",
  "struck",
  "took",
  "told",
  "thought",
  "undertook",
  "underwent",
  "understood",
  "withdrew",
]);

/**
 * Words ending in "-ed" that describe the person, not what they did
 * ("Experienced in…", "Motivated…"), vague openers the rewrite replaces
 * ("Worked on…", "Helped with…"), or no verb at all.
 */
const NOT_ACTIONS = new Set([
  "advanced",
  "assisted",
  "based",
  "detailed",
  "dedicated",
  "embedded",
  "experienced",
  "helped",
  "hundred",
  "interested",
  "involved",
  "limited",
  "motivated",
  "participated",
  "related",
  "skilled",
  "speed",
  "talented",
  "tasked",
  "varied",
  "worked",
]);

/**
 * Whether a bullet opens with a past-tense verb: one from the list, an
 * irregular past ("stood", "oversaw"), or any regular "-ed" verb
 * ("Spearheaded", "Authored"), so real CVs are not marked down for verbs
 * the list happens to lack.
 */
export function startsWithActionVerb(bullet: string): boolean {
  const first = firstWord(bullet);
  if (!first) return false;
  if (ACTION_VERBS.has(first) || IRREGULAR_PAST.has(first)) return true;
  return first.length >= 5 && first.endsWith("ed") && !NOT_ACTIONS.has(first);
}

/** A result is anything measurable: a number, a percentage, a duration. */
export function hasResult(bullet: string): boolean {
  return /\d/.test(bullet);
}

const phrase = (text: string, words: string[]) =>
  words.filter((word) =>
    new RegExp(
      `(^|[^a-z])${word.replace(/[-]/g, "[- ]?")}([^a-z]|$)`,
      "i",
    ).test(text),
  );

export function weakPhrases(text: string): string[] {
  return phrase(text, WEAK_PHRASES);
}

export function cliches(text: string): string[] {
  return phrase(text, CLICHES);
}

/** First-person words, which CV bullets leave out. */
export function firstPerson(text: string): boolean {
  return /(^|[^a-z'])(i|my|me|myself)([^a-z']|$)/i.test(text);
}

function datesValid(profile: Profile): boolean {
  const ranges = [...profile.experiences, ...profile.educations];
  return ranges.every(
    (range) =>
      DATE.test(range.start) &&
      (range.end === null ||
        (DATE.test(range.end) && range.start <= range.end)),
  );
}

const quote = (text: string) =>
  `“${text.length > 90 ? `${text.slice(0, 87).trimEnd()}…` : text}”`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const share = (part: number, whole: number) => (whole === 0 ? 1 : part / whole);

/** Developer, engineer and programmer name the same job in a title. */
function sameRole(text: string): string {
  return text.replace(/\b(engineer|programmer|developer)s?\b/g, "developer");
}

/** Significant words of a job title: "Junior Backend Developer (m/w/d)" → backend, developer. */
function titleWords(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .split(/[^a-z0-9+#.]+/)
    .filter(
      (word) =>
        word.length > 1 &&
        ![
          "junior",
          "senior",
          "intern",
          "internship",
          "working",
          "student",
          "werkstudent",
          "trainee",
          "graduate",
          "entry",
          "level",
          "the",
          "and",
          "for",
          "with",
          "m",
          "w",
          "d",
          "f",
        ].includes(word),
    );
}

export function atsReport(
  withBlanks: Profile,
  {
    job = null,
    options = defaultCvOptions,
  }: { job?: AtsJob | null; options?: CvOptions } = {},
): AtsReport {
  // An entry nothing is typed into yet is not on the CV (lib/core/entries.ts).
  const profile = withoutBlankEntries(withBlanks);
  const sections = visibleSections(profile, options);
  const shown = (id: (typeof sections)[number]) => sections.includes(id);
  const bullets = [
    ...(shown("experience")
      ? profile.experiences.flatMap((item) => item.bullets)
      : []),
    ...(shown("projects")
      ? profile.projects.flatMap((item) => item.bullets)
      : []),
  ]
    .map((bullet) => bullet.trim())
    .filter(Boolean);
  const text = cvPlainText(profile, options);
  const parsed = readCv(text);
  const marks: Record<string, string[]> = {};
  const mark = (bullet: string, problem: string) => {
    (marks[bullet] ??= []).push(problem);
  };

  const noVerb = bullets.filter((bullet) => !startsWithActionVerb(bullet));
  const noResult = bullets.filter((bullet) => !hasResult(bullet));
  const tooLong = bullets.filter((bullet) => bullet.length > BULLET_MAX);
  const tooShort = bullets.filter((bullet) => bullet.length < BULLET_MIN);
  const weak = bullets.filter((bullet) => weakPhrases(bullet).length > 0);
  const personal = bullets.filter(firstPerson);
  noVerb.forEach((bullet) => mark(bullet, "Starts without an action verb"));
  noResult.forEach((bullet) => mark(bullet, "No measurable result"));
  tooLong.forEach((bullet) => mark(bullet, "Too long: keep it to two lines"));
  tooShort.forEach((bullet) => mark(bullet, "Too short to show what you did"));
  weak.forEach((bullet) =>
    mark(bullet, `Weak phrase: “${weakPhrases(bullet)[0]}”`),
  );
  personal.forEach((bullet) => mark(bullet, "Uses “I” or “my”"));

  // The same opening verb three or more times reads as a template.
  const verbs = new Map<string, number>();
  for (const bullet of bullets) {
    if (startsWithActionVerb(bullet)) {
      const verb = firstWord(bullet);
      verbs.set(verb, (verbs.get(verb) ?? 0) + 1);
    }
  }
  const repeated = [...verbs].filter(([, count]) => count >= 3);

  const missingContact = (
    [
      ["name", profile.fullName],
      ["email", profile.email],
      ["phone", profile.phone],
      ["location", profile.location],
    ] as const
  )
    .filter(([, value]) => value.trim() === "")
    .map(([name]) => name);

  const roleCounts = [
    ...(shown("experience")
      ? profile.experiences.map((item) => ({
          where: item.title || item.company || "A role",
          count: item.bullets.filter((b) => b.trim()).length,
          min: 2,
          max: 6,
        }))
      : []),
  ].filter((role) => role.count < role.min || role.count > role.max);

  const summary = profile.summary.trim();
  const clicheWords = cliches([summary, ...bullets].join("\n"));
  const maxBullets = profile.experienceLevel === "junior" ? 22 : 16;
  const wordRange =
    profile.experienceLevel === "junior" ? [300, 850] : [200, 700];

  const sectionParts = [
    profile.experiences.length + profile.projects.length > 0,
    profile.educations.length > 0,
    profile.skills.length >= 5,
  ];

  // Read back: what an ATS found, against what the profile holds.
  const readBack = [
    {
      ok: parsed.name === profile.fullName.trim() && parsed.name !== "",
      what: "name",
    },
    {
      ok: !profile.email.trim() || parsed.email === profile.email.trim(),
      what: "email",
    },
    { ok: !profile.phone.trim() || parsed.phone !== null, what: "phone" },
    {
      ok:
        !shown("experience") ||
        parsed.positions.length === profile.experiences.length,
      what: "the dates of every role",
    },
    {
      ok:
        !shown("education") ||
        parsed.education.length === profile.educations.length,
      what: "the dates of your education",
    },
  ];
  const unread = readBack.filter((part) => !part.ok).map((part) => part.what);

  const checks: (CvCheck & { applies?: boolean })[] = [
    {
      id: "contact",
      category: "essentials",
      label: "Name, email, phone and location are on the CV",
      passed: missingContact.length === 0,
      severity: "high",
      ratio: share(4 - missingContact.length, 4),
      fix: `Add your ${missingContact.join(", ")} to your profile.`,
    },
    {
      id: "email",
      category: "essentials",
      label: "The email address is valid",
      applies: profile.email.trim() !== "",
      passed: EMAIL.test(profile.email.trim()),
      severity: "high",
      ratio: EMAIL.test(profile.email.trim()) ? 1 : 0,
      fix: `“${profile.email.trim()}” is not a valid email address.`,
    },
    {
      id: "headline",
      category: "essentials",
      label: "A job title sits under your name",
      passed: profile.headline.trim() !== "",
      severity: "medium",
      ratio: profile.headline.trim() ? 1 : 0,
      fix: "Add a headline such as “Backend developer”: systems match it against the job title.",
    },
    {
      id: "sections",
      category: "essentials",
      label: "Experience or projects, education and skills are filled in",
      passed: sectionParts.every(Boolean),
      severity: "high",
      ratio: share(sectionParts.filter(Boolean).length, 3),
      fix: "Add at least one experience or project, your education and five skills.",
    },
    {
      id: "links",
      category: "essentials",
      label: "GitHub or LinkedIn link included",
      passed: !!(profile.links.github || profile.links.linkedin),
      severity: "low",
      ratio: profile.links.github || profile.links.linkedin ? 1 : 0,
      fix: "Add your GitHub or LinkedIn URL to your profile.",
    },
    {
      id: "verbs",
      category: "content",
      label: "Every bullet starts with an action verb",
      applies: bullets.length > 0,
      passed: noVerb.length === 0,
      severity: "medium",
      ratio: share(bullets.length - noVerb.length, bullets.length),
      fix: `Start ${plural(noVerb.length, "bullet")} with a verb such as Built, Led or Reduced.`,
      items: noVerb.map(quote),
    },
    {
      id: "results",
      category: "content",
      label: "Most bullets include a measurable result",
      passed: bullets.length > 0 && noResult.length / bullets.length <= 0.25,
      severity: "high",
      ratio:
        bullets.length === 0
          ? 0
          : Math.min(
              1,
              (bullets.length - noResult.length) / bullets.length / 0.75,
            ),
      fix:
        bullets.length === 0
          ? "Add bullet points to your experience or projects, each with a result."
          : `Add a result (a number, a percentage, a time saved) to ${plural(noResult.length, "bullet")}.`,
      items: noResult.map(quote),
    },
    {
      id: "weak",
      category: "content",
      label: "No phrases that hide what you did",
      applies: bullets.length > 0,
      passed: weak.length === 0,
      severity: "medium",
      ratio: share(bullets.length - weak.length, bullets.length),
      fix: `Replace “${weakPhrases(weak[0] ?? "")[0] ?? ""}” and similar with what you actually did (${plural(weak.length, "bullet")}).`,
      items: weak.map(quote),
    },
    {
      id: "length",
      category: "content",
      label: "Bullets are one or two lines long",
      applies: bullets.length > 0,
      passed: tooLong.length + tooShort.length === 0,
      severity: "low",
      ratio: share(
        bullets.length - tooLong.length - tooShort.length,
        bullets.length,
      ),
      fix: [
        tooLong.length
          ? `Shorten ${plural(tooLong.length, "bullet")} to two lines`
          : "",
        tooShort.length
          ? `say more in ${plural(tooShort.length, "short bullet")}`
          : "",
      ]
        .filter(Boolean)
        .join("; ")
        .replace(/^./, (c) => c.toUpperCase())
        .concat("."),
      items: [...tooLong, ...tooShort].map(quote),
    },
    {
      id: "cliches",
      category: "content",
      label: "No clichés recruiters skim past",
      passed: clicheWords.length === 0,
      severity: "low",
      ratio: clicheWords.length === 0 ? 1 : clicheWords.length === 1 ? 0.5 : 0,
      fix: `Show it instead of saying it: ${clicheWords.map((word) => `“${word}”`).join(", ")}.`,
      items: clicheWords,
    },
    {
      id: "pronouns",
      category: "content",
      label: "Bullets leave out “I” and “my”",
      applies: bullets.length > 0,
      passed: personal.length === 0,
      severity: "low",
      ratio: share(bullets.length - personal.length, bullets.length),
      fix: `Start with the verb instead: “Built…”, not “I built…” (${plural(personal.length, "bullet")}).`,
      items: personal.map(quote),
    },
    {
      id: "variety",
      category: "content",
      label: "Opening verbs vary",
      applies: bullets.length >= 4,
      passed: repeated.length === 0,
      severity: "low",
      ratio: repeated.length === 0 ? 1 : 0.4,
      fix: `${repeated.map(([verb, count]) => `“${verb[0].toUpperCase()}${verb.slice(1)}” opens ${count} bullets`).join(", ")}. Vary them.`,
    },
    {
      id: "summary",
      category: "content",
      label: "Summary is between 150 and 400 characters",
      applies: !options.hidden.includes("summary"),
      passed: summary.length >= 150 && summary.length <= 400,
      severity: "low",
      ratio:
        summary.length >= 150 && summary.length <= 400
          ? 1
          : summary.length === 0
            ? 0
            : 0.5,
      fix:
        summary.length === 0
          ? "Write a two- or three-sentence summary: who you are, what you build, what you want next."
          : `Your summary has ${summary.length} characters. Aim for 150 to 400.`,
    },
    {
      id: "roles",
      category: "content",
      label: "Each role has 2 to 6 bullets",
      applies: shown("experience"),
      passed: roleCounts.length === 0,
      severity: "low",
      ratio: share(
        profile.experiences.length - roleCounts.length,
        profile.experiences.length,
      ),
      fix: roleCounts
        .map((role) => `${role.where}: ${plural(role.count, "bullet")}`)
        .join("; ")
        .concat(". Aim for 2 to 6 per role."),
    },
    {
      id: "dates",
      category: "format",
      label: "Every date is in one format and in the right order",
      passed: datesValid(profile),
      severity: "high",
      ratio: datesValid(profile) ? 1 : 0,
      fix: "Use month and year for every start and end date, the end after the start.",
    },
    {
      id: "readback",
      category: "format",
      label: "An ATS reads your details back correctly",
      passed: unread.length === 0,
      severity: "high",
      ratio: share(readBack.length - unread.length, readBack.length),
      fix: `A parser could not read ${unread.join(", ")}. Check them in your profile.`,
    },
    {
      id: "words",
      category: "format",
      label: "Length suits your level",
      passed:
        parsed.words >= wordRange[0] &&
        parsed.words <= wordRange[1] &&
        bullets.length <= maxBullets,
      severity: "medium",
      ratio:
        parsed.words < wordRange[0]
          ? parsed.words / wordRange[0]
          : parsed.words > wordRange[1] || bullets.length > maxBullets
            ? 0.5
            : 1,
      fix:
        parsed.words < wordRange[0]
          ? `${parsed.words} words: add detail to reach about ${wordRange[0]}.`
          : `${parsed.words} words and ${plural(bullets.length, "bullet")}: cut to about ${wordRange[1]} words and ${maxBullets} bullets.`,
    },
  ];

  // Against a job ad: the keywords, the title, the soft skills.
  let match: AtsReport["match"] = null;
  if (job && job.text.trim()) {
    const wanted = extractKeywords(job.text);
    const keywords = matchKeywords(wanted, text);
    const softWanted = extractSoftSkills(job.text);
    const softHave = new Set(extractSoftSkills(text));
    const soft = {
      matched: softWanted.filter((skill) => softHave.has(skill)),
      missing: softWanted.filter((skill) => !softHave.has(skill)),
    };
    const words = titleWords(job.title);
    const own = sameRole(
      [profile.headline, profile.summary, profile.targetRole]
        .join(" ")
        .toLowerCase(),
    );
    const titleHit =
      words.length > 0 &&
      words.filter((word) => own.includes(sameRole(word))).length /
        words.length >=
        0.6;
    match = { keywords, soft, title: titleHit };
    checks.push(
      {
        id: "keywords",
        category: "match",
        label: "The ad's hard skills appear on your CV",
        applies: wanted.length > 0,
        passed: keywords.score >= 70,
        severity: "high",
        ratio: keywords.score / 100,
        fix: `${keywords.missing.length} of ${wanted.length} skills from the ad are missing. Add the ones you really have.`,
        items: keywords.missing,
      },
      {
        id: "title",
        category: "match",
        label: "Your headline matches the job title",
        applies: words.length > 0,
        passed: titleHit,
        severity: "medium",
        ratio: titleHit ? 1 : 0,
        fix: `Use the ad's title, “${job.title.trim()}”, in your headline or summary if it fits you.`,
      },
      {
        id: "soft",
        category: "match",
        label: "The soft skills the ad asks for show up",
        applies: softWanted.length > 0,
        passed: soft.missing.length === 0,
        severity: "low",
        ratio: share(soft.matched.length, softWanted.length),
        fix: `Show ${soft.missing.join(", ").toLowerCase()} through a bullet, rather than listing them.`,
        items: soft.missing,
      },
    );
  }

  const applied = checks.filter((check) => check.applies !== false);
  const weights = CATEGORY_WEIGHT[match ? "job" : "general"];
  const categories = (Object.keys(weights) as AtsCategoryId[])
    .filter((id) => applied.some((check) => check.category === id))
    .map((id) => {
      const inPart = applied.filter((check) => check.category === id);
      const total = inPart.reduce(
        (sum, check) => sum + WEIGHT[check.severity],
        0,
      );
      const earned = inPart.reduce(
        (sum, check) =>
          sum + WEIGHT[check.severity] * Math.max(0, Math.min(1, check.ratio)),
        0,
      );
      const ratio = total === 0 ? 1 : earned / total;
      const max = weights[id] ?? 0;
      return {
        id,
        ...ATS_CATEGORIES[id],
        score: Math.round(ratio * 100),
        points: Math.round(ratio * max),
        max,
      };
    });
  const maxTotal = categories.reduce((sum, category) => sum + category.max, 0);
  const score = Math.round(
    (categories.reduce(
      (sum, category) => sum + (category.score / 100) * category.max,
      0,
    ) /
      Math.max(1, maxTotal)) *
      100,
  );

  return {
    score,
    verdict:
      score >= 85
        ? "excellent"
        : score >= 70
          ? "good"
          : score >= 50
            ? "fair"
            : "weak",
    categories,
    checks: applied.map((check): CvCheck => {
      const done: CvCheck = {
        id: check.id,
        category: check.category,
        label: check.label,
        passed: check.passed,
        severity: check.severity,
        ratio: check.ratio,
      };
      return check.passed
        ? done
        : { ...done, fix: check.fix, items: check.items };
    }),
    match,
    stats: {
      words: parsed.words,
      bullets: bullets.length,
      withVerb: bullets.length - noVerb.length,
      withResult: bullets.length - noResult.length,
    },
    parsed,
    marks,
  };
}

/** The general check, without a job ad (Home's readiness uses it). */
export function checkCv(profile: Profile): CvReport {
  const { score, checks } = atsReport(profile);
  return { score, checks };
}
