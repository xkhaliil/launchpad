import { extractKeywords } from "./keywords";
import { fold } from "./places";
import { KNOWN_SKILLS, ROLES, skillCategory } from "./roles";
import type {
  Certification,
  Education,
  Experience,
  Language,
  Profile,
  Project,
} from "./types";

/*
 * Importing a CV (onboarding's first step, and Profile → Import from CV).
 * The browser turns the file into text (lib/cv-text.ts); the server's AI
 * sorts the text into profile fields (lib/server/ai/writer.ts, readCv);
 * this file holds the parts that need no AI: reading contact details and
 * skills, cleaning dates, dropping whatever the CV does not say, and
 * merging into a profile without overwriting what is already there.
 */

type Item<T> = Omit<T, "id">;

export type CvImport = {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  links: { linkedin?: string; github?: string; website?: string };
  summary: string;
  experiences: Item<Experience>[];
  educations: Item<Education>[];
  projects: Item<Project>[];
  skills: string[];
  languages: Language[];
  certifications: Item<Certification>[];
};

export function emptyImport(): CvImport {
  return {
    fullName: "",
    headline: "",
    email: "",
    phone: "",
    location: "",
    links: {},
    summary: "",
    experiences: [],
    educations: [],
    projects: [],
    skills: [],
    languages: [],
    certifications: [],
  };
}

/** Section titles CVs use, in English, German and French. */
const HEADINGS =
  /^(summary|profile|professional summary|about( me)?|objective|experience|work experience|professional experience|employment( history)?|work history|education|academic background|projects?|personal projects|skills|technical skills|core skills|competencies|languages|certifications?|certificates|courses|awards|interests|hobbies|references|publications|volunteering|contact|berufserfahrung|ausbildung|kenntnisse|f[aä]higkeiten|sprachen|projekte|zertifikate|exp[ée]rience( professionnelle)?|formation|comp[ée]tences|langues|projets)\s*:?$/i;

export function isHeading(line: string): boolean {
  return HEADINGS.test(line.trim());
}

const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

/* ------------------------------------------------- contact and links --- */

const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;

function findPhone(text: string): string {
  const candidates = text.match(/\+?\d[\d ().\-/]{6,}\d/g) ?? [];
  const phones = candidates
    .map((value) => value.trim())
    .filter((value) => {
      const digits = value.replace(/\D/g, "").length;
      // Not a date range ("2019 - 2021") or a short number.
      return (
        digits >= 8 &&
        digits <= 15 &&
        !/^(19|20)\d{2}\s*[-–/]\s*(19|20)\d{2}$/.test(value) &&
        !/^\d{4}\s*-\s*\d{2}(\s*-\s*\d{2})?$/.test(value)
      );
    });
  // An international number first.
  return phones.find((value) => value.startsWith("+")) ?? phones[0] ?? "";
}

function findLinks(text: string): CvImport["links"] {
  const links: CvImport["links"] = {};
  const linkedin = text.match(
    /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w\-%]+/i,
  );
  if (linkedin) links.linkedin = linkedin[0].replace(/^https?:\/\//i, "");
  const github = text.match(
    /(?:https?:\/\/)?(?:www\.)?github\.com\/[\w-]+(?![\w-]*\/[\w-])/i,
  );
  if (github) links.github = github[0].replace(/^https?:\/\/(www\.)?/i, "");
  const website = (
    text.match(/(?:https?:\/\/|www\.)[^\s,;()<>]+\.[a-z]{2,}[^\s,;()<>]*/gi) ??
    []
  ).find((url) => !/linkedin\.com|github\.com/i.test(url));
  if (website) links.website = website.replace(/^https?:\/\//i, "");
  return links;
}

/** "ADA LOVELACE" → "Ada Lovelace"; names already in mixed case stay. */
export function nameCase(value: string): string {
  return value === value.toUpperCase()
    ? value
        .toLowerCase()
        .replace(
          /(^|[\s'-])(\p{L})/gu,
          (_, start, letter) => start + letter.toUpperCase(),
        )
    : value;
}

function isNameLine(line: string): boolean {
  const words = line.split(" ");
  return (
    words.length >= 2 &&
    words.length <= 4 &&
    line.length <= 40 &&
    !/[\d@:/|•]/.test(line) &&
    words.every((word) => /^\p{Lu}[\p{L}'’.-]*$/u.test(word)) &&
    !isHeading(line)
  );
}

/** What the CV's text says without AI: contact details, summary, skills. */
export function cvFromText(text: string): CvImport {
  const result = emptyImport();
  const all = lines(text);
  result.email = text.match(EMAIL)?.[0] ?? "";
  result.phone = findPhone(text);
  result.links = findLinks(text);

  // The name: one of the first lines, two to four capitalised words.
  const top = all.slice(0, 8);
  const at = top.findIndex(isNameLine);
  if (at >= 0) {
    result.fullName = nameCase(top[at]);
    // The headline: the next short line, when it is not contact details.
    const next = top[at + 1];
    if (
      next &&
      next.length <= 90 &&
      !EMAIL.test(next) &&
      !/\d{5,}|linkedin|github|https?:/i.test(next) &&
      !isHeading(next)
    ) {
      result.headline = next;
    }
  }

  // The summary: the lines under a "Summary" or "Profile" heading.
  const start = all.findIndex((line) =>
    /^(summary|profile|professional summary|about( me)?|objective)\s*:?$/i.test(
      line,
    ),
  );
  if (start >= 0) {
    const body: string[] = [];
    for (const line of all.slice(start + 1)) {
      if (isHeading(line) || body.join(" ").length > 900) break;
      body.push(line);
    }
    result.summary = body.join(" ");
  }

  result.skills = findSkills(text);
  return result;
}

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The known skills a text names, in the catalogue's spelling. */
export function findSkills(text: string): string[] {
  const found = new Set(extractKeywords(text));
  for (const name of KNOWN_SKILLS) {
    if (name.length < 2 || found.has(name)) continue;
    const pattern = new RegExp(
      `(?<![\\w+#.])${escape(name)}(?![\\w+#])`,
      // Short names ("Go", "Dart") only in their own spelling.
      name.length <= 4 ? "" : "i",
    );
    if (pattern.test(text)) found.add(name);
  }
  return [...found];
}

/* --------------------------------------------------------------- dates --- */

const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
  // German and French spellings that differ.
  mär: 3,
  mrz: 3,
  mai: 5,
  okt: 10,
  dez: 12,
  janv: 1,
  févr: 2,
  fev: 2,
  avr: 4,
  juin: 6,
  juil: 7,
  août: 8,
  aout: 8,
  déc: 12,
};

const PRESENT =
  /^(present|current|now|today|ongoing|heute|aktuell|bis heute|actuel|aujourd'hui|en cours)$/i;

/**
 * A CV date as the profile stores it: "2023-09", or "2023" when only the
 * year is given (no month is made up). "Present" → null; unknown → "".
 */
export function normalizeDate(value: string | null | undefined): string | null {
  const text = (value ?? "").trim().replace(/\.$/, "");
  if (!text) return "";
  if (PRESENT.test(text)) return null;
  let match = text.match(/^((?:19|20)\d{2})-(\d{1,2})(?:-\d{1,2})?$/);
  if (match) return `${match[1]}-${match[2].padStart(2, "0")}`;
  match = text.match(/^(\d{1,2})[./](\d{4})$/);
  if (match && Number(match[1]) >= 1 && Number(match[1]) <= 12) {
    return `${match[2]}-${match[1].padStart(2, "0")}`;
  }
  match = text.match(/^(\p{L}{3,9})\.?\s+((?:19|20)\d{2})$/u);
  if (match) {
    const month =
      MONTHS[match[1].toLowerCase()] ??
      MONTHS[match[1].toLowerCase().slice(0, 3)];
    if (month) return `${match[2]}-${String(month).padStart(2, "0")}`;
  }
  match = text.match(/^((?:19|20)\d{2})$/);
  if (match) return match[1];
  return "";
}

/* ----------------------------------------------------------- grounding --- */

const words = (value: string) =>
  fold(value)
    .split(/[^\p{L}\p{N}+#]+/u)
    .filter((word) => word.length > 0);

/**
 * Whether the CV says `value`: all of its words appear in the text, or at
 * least `share` of them (for sentences the AI may have re-flowed).
 */
export function inText(value: string, text: string, share = 1): boolean {
  const list = words(value);
  if (list.length === 0) return false;
  const haystack = new Set(words(text));
  const found = list.filter((word) => haystack.has(word)).length;
  return found / list.length >= share;
}

const clean = (value: unknown, max = 300) =>
  typeof value === "string"
    ? value.replace(/\s+/g, " ").trim().slice(0, max)
    : "";

/**
 * Keeps only what the CV's text says: a value whose words are not in the
 * text is dropped (an AI can invent), dates are cleaned, lists are capped.
 */
export function groundImport(raw: CvImport, text: string): CvImport {
  const say = (value: unknown, max = 300, share = 1) => {
    const value_ = clean(value, max);
    return value_ && inText(value_, text, share) ? value_ : "";
  };
  const date = (value: unknown) => {
    const normal = normalizeDate(clean(value, 40));
    // The year must be in the CV too.
    return normal && !text.includes(normal.slice(0, 4)) ? "" : normal;
  };
  const sentences = (list: unknown, max: number) =>
    (Array.isArray(list) ? list : [])
      .map((item) => say(item, 400, 0.85))
      .filter(Boolean)
      .slice(0, max);
  const contact = cvFromText(text);
  const email = clean(raw.email, 200);

  return {
    fullName: nameCase(say(raw.fullName, 120)) || contact.fullName,
    headline: say(raw.headline, 160, 0.9) || contact.headline,
    // Contact details come from the text itself when they can.
    email:
      contact.email || (EMAIL.test(email) && text.includes(email) ? email : ""),
    phone: contact.phone || say(raw.phone, 40),
    location: say(raw.location, 120),
    links: {
      ...Object.fromEntries(
        Object.entries(raw.links ?? {})
          .map(([key, value]) => [key, clean(value, 200)])
          .filter(
            ([, value]) =>
              value &&
              fold(text).includes(
                fold(value).replace(/^https?:\/\/(www\.)?/, ""),
              ),
          ),
      ),
      ...contact.links,
    },
    summary: say(raw.summary, 1500, 0.85) || contact.summary,
    experiences: (raw.experiences ?? [])
      .map((item) => ({
        title: say(item.title, 140),
        company: say(item.company, 140),
        location: say(item.location, 120),
        start: date(item.start) ?? "",
        end: item.end === null ? null : date(item.end),
        bullets: sentences(item.bullets, 10),
      }))
      .filter((item) => item.title || item.company)
      .slice(0, 20),
    educations: (raw.educations ?? [])
      .map((item) => ({
        school: say(item.school, 160),
        degree: say(item.degree, 160),
        field: say(item.field, 160),
        start: date(item.start) ?? "",
        end: item.end === null ? null : date(item.end),
        ...(say(item.grade, 40) ? { grade: say(item.grade, 40) } : {}),
      }))
      .filter((item) => item.school || item.degree)
      .slice(0, 10),
    projects: (raw.projects ?? [])
      .map((item) => ({
        name: say(item.name, 120),
        description: say(item.description, 500, 0.85),
        tech: (item.tech ?? [])
          .map((tech) => say(tech, 40))
          .filter(Boolean)
          .slice(0, 15),
        ...(say(item.liveUrl, 200) ? { liveUrl: say(item.liveUrl, 200) } : {}),
        ...(say(item.repoUrl, 200) ? { repoUrl: say(item.repoUrl, 200) } : {}),
        bullets: sentences(item.bullets, 8),
      }))
      .filter((item) => item.name)
      .slice(0, 15),
    skills: unique([
      ...(raw.skills ?? []).map((skill) => say(skill, 50)).filter(Boolean),
      ...contact.skills,
    ]).slice(0, 50),
    languages: (raw.languages ?? [])
      .map((item) => ({ name: say(item.name, 40), level: say(item.level, 40) }))
      .filter((item) => item.name)
      .slice(0, 10),
    certifications: (raw.certifications ?? [])
      .map((item) => ({
        name: say(item.name, 160),
        issuer: say(item.issuer, 120),
        date: date(item.date) ?? "",
      }))
      .filter((item) => item.name)
      .slice(0, 15),
  };
}

function unique(list: string[]): string[] {
  const seen = new Set<string>();
  return list.filter((item) => {
    const key = fold(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/* ------------------------------------------------------------- merging --- */

/** How much an import holds, for the review screen and notices. */
export function importCounts(data: CvImport) {
  const basics = [
    data.fullName,
    data.headline,
    data.email,
    data.phone,
    data.location,
    data.summary,
    ...Object.values(data.links),
  ].filter(Boolean).length;
  return {
    basics,
    experiences: data.experiences.length,
    educations: data.educations.length,
    projects: data.projects.length,
    skills: data.skills.length,
    languages: data.languages.length,
    certifications: data.certifications.length,
    total:
      basics +
      data.experiences.length +
      data.educations.length +
      data.projects.length +
      data.skills.length +
      data.languages.length +
      data.certifications.length,
  };
}

/** After the student's edits: trimmed, with empty lines and entries gone. */
export function tidyImport(data: CvImport): CvImport {
  const t = (value: string | undefined) => (value ?? "").trim();
  const list = (items: string[]) =>
    items.map((item) => item.trim()).filter(Boolean);
  const end = (value: string | null) =>
    value === null ? null : t(value) || null;
  return {
    fullName: t(data.fullName),
    headline: t(data.headline),
    email: t(data.email),
    phone: t(data.phone),
    location: t(data.location),
    links: Object.fromEntries(
      Object.entries(data.links)
        .map(([key, value]) => [key, t(value)])
        .filter(([, value]) => value),
    ),
    summary: t(data.summary),
    experiences: data.experiences
      .map((item) => ({
        ...item,
        title: t(item.title),
        company: t(item.company),
        location: t(item.location),
        start: t(item.start),
        end: end(item.end),
        bullets: list(item.bullets),
      }))
      .filter((item) => item.title || item.company),
    educations: data.educations
      .map((item) => ({
        ...item,
        school: t(item.school),
        degree: t(item.degree),
        field: t(item.field),
        start: t(item.start),
        end: end(item.end),
      }))
      .filter((item) => item.school || item.degree),
    projects: data.projects
      .map((item) => ({
        ...item,
        name: t(item.name),
        description: t(item.description),
        tech: list(item.tech),
        bullets: list(item.bullets),
      }))
      .filter((item) => item.name),
    skills: unique(list(data.skills)),
    languages: data.languages
      .map((item) => ({ name: t(item.name), level: t(item.level) }))
      .filter((item) => item.name),
    certifications: data.certifications
      .map((item) => ({
        name: t(item.name),
        issuer: t(item.issuer),
        date: t(item.date),
      }))
      .filter((item) => item.name),
  };
}

/**
 * Puts an import into a profile: empty fields are filled, nothing already
 * there is overwritten, and entries that are new are added (one already in
 * the profile, by company and title or school and degree, is left alone).
 */
export function mergeImport(
  profile: Profile,
  imported: CvImport,
  newId: () => string,
): { profile: Profile; added: string[] } {
  const data = tidyImport(imported);
  const added: string[] = [];
  const next: Profile = { ...profile, links: { ...profile.links } };
  const fill = <
    K extends
      "fullName" | "headline" | "email" | "phone" | "location" | "summary",
  >(
    key: K,
    label: string,
  ) => {
    if (!next[key].trim() && data[key].trim()) {
      next[key] = data[key].trim();
      added.push(label);
    }
  };
  fill("fullName", "name");
  fill("headline", "headline");
  fill("email", "email");
  fill("phone", "phone");
  fill("location", "location");
  fill("summary", "summary");
  for (const key of ["linkedin", "github", "website"] as const) {
    const value = data.links[key]?.trim();
    if (value && !next.links[key]?.trim()) {
      next.links[key] = value;
      added.push(
        key === "website"
          ? "website link"
          : `${key === "linkedin" ? "LinkedIn" : "GitHub"} link`,
      );
    }
  }

  const add = <
    T,
    K extends "experiences" | "educations" | "projects" | "certifications",
  >(
    key: K,
    items: Item<T>[],
    sameAs: (item: Item<T>) => string,
    existing: (item: Profile[K][number]) => string,
    word: [string, string],
  ) => {
    const have = new Set(next[key].map((item) => existing(item as never)));
    const fresh = items.filter((item) => {
      const id = sameAs(item);
      if (!id || have.has(id)) return false;
      have.add(id);
      return true;
    });
    if (fresh.length) {
      next[key] = [
        ...next[key],
        ...fresh.map((item) => ({ ...item, id: newId() })),
      ] as Profile[K];
      added.push(`${fresh.length} ${fresh.length === 1 ? word[0] : word[1]}`);
    }
  };
  const key = (...parts: string[]) => parts.map(fold).join("|");
  add<Experience, "experiences">(
    "experiences",
    data.experiences,
    (item) => key(item.company, item.title),
    (item) => key(item.company, item.title),
    ["experience", "experiences"],
  );
  add<Education, "educations">(
    "educations",
    data.educations,
    (item) => key(item.school, item.degree),
    (item) => key(item.school, item.degree),
    ["education", "educations"],
  );
  add<Project, "projects">(
    "projects",
    data.projects,
    (item) => key(item.name),
    (item) => key(item.name),
    ["project", "projects"],
  );
  add<Certification, "certifications">(
    "certifications",
    data.certifications,
    (item) => key(item.name),
    (item) => key(item.name),
    ["certification", "certifications"],
  );

  const haveSkill = new Set(next.skills.map((skill) => fold(skill.name)));
  const skills = data.skills.filter((name) => !haveSkill.has(fold(name)));
  if (skills.length) {
    next.skills = [
      ...next.skills,
      ...skills.map((name) => ({ name, category: skillCategory(name) })),
    ];
    added.push(`${skills.length} ${skills.length === 1 ? "skill" : "skills"}`);
  }
  const haveLanguage = new Set(next.languages.map((item) => fold(item.name)));
  const languages = data.languages.filter(
    (item) => !haveLanguage.has(fold(item.name)),
  );
  if (languages.length) {
    next.languages = [...next.languages, ...languages];
    added.push(
      `${languages.length} ${languages.length === 1 ? "language" : "languages"}`,
    );
  }
  return { profile: next, added };
}

/** The catalogue role a CV points to (its headline or latest title). */
export function guessRole(data: CvImport): string {
  const texts = [
    data.headline,
    ...data.experiences.slice(0, 2).map((item) => item.title),
  ]
    .map(fold)
    .filter(Boolean);
  for (const text of texts) {
    // The longest name that fits wins: "backend developer" over "developer".
    let best = { title: "", length: 0 };
    for (const role of ROLES) {
      for (const name of [role.title, ...role.aliases]) {
        const folded = fold(name);
        if (
          folded.length > 3 &&
          folded.length > best.length &&
          text.includes(folded)
        ) {
          best = { title: role.title, length: folded.length };
        }
      }
    }
    if (best.title) return best.title;
  }
  return "";
}
