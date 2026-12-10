import type { Profile } from "./types";

/*
 * What an AI provider is told about a student, and the check that it did
 * not make anything up (plan.md, section 6.0: never invent facts).
 *
 * Only what the writing needs is sent: no email, phone or links. The name
 * is not sent either; the app signs letters itself.
 */

const line = (label: string, value: string | undefined | null) =>
  value?.trim() ? `${label}: ${value.trim()}` : "";

const period = (start: string, end: string | null) =>
  `${start || "?"} to ${end ?? "present"}`;

/**
 * Whether a date range has ended: its end ("2024-09", or "2024" for a
 * year) lies before `now`. No end means it is still going.
 */
export function hasEnded(end: string | null, now = new Date()): boolean {
  const text = end?.trim() ?? "";
  const match = text.match(/^(\d{4})(?:-(\d{2}))?/);
  if (!match) return false;
  const year = Number(match[1]);
  // The first day after the end month (or year).
  const after = match[2]
    ? new Date(year, Number(match[2]), 1)
    : new Date(year + 1, 0, 1);
  return after.getTime() <= now.getTime();
}

/** The profile as plain text facts, the only thing a draft may use. */
export function profileFacts(profile: Profile): string {
  const sections = [
    [
      line("Target role", profile.targetRole),
      line("Level", profile.experienceLevel),
      line("Headline", profile.headline),
      line("City", profile.location.split(",")[0]),
      line("Summary", profile.summary),
    ],
    profile.experiences.length
      ? [
          "Experience:",
          ...profile.experiences.flatMap((item) => [
            `- ${item.title} at ${item.company}${item.location ? `, ${item.location}` : ""} (${period(item.start, item.end)})`,
            ...item.bullets
              .filter((bullet) => bullet.trim())
              .map((bullet) => `  - ${bullet.trim()}`),
          ]),
        ]
      : [],
    profile.projects.length
      ? [
          "Projects:",
          ...profile.projects.flatMap((item) => [
            `- ${item.name}${item.description ? `: ${item.description}` : ""}${item.tech.length ? ` (${item.tech.join(", ")})` : ""}`,
            ...item.bullets
              .filter((bullet) => bullet.trim())
              .map((bullet) => `  - ${bullet.trim()}`),
          ]),
        ]
      : [],
    profile.educations.length
      ? [
          "Education:",
          ...profile.educations.map(
            (item) =>
              // Finished or not, said outright so the tense is right.
              `- ${[item.degree, item.field].filter(Boolean).join(" ")} at ${item.school} (${period(item.start, item.end)}, ${hasEnded(item.end) ? "finished" : "ongoing"})${item.grade ? `, grade ${item.grade}` : ""}`,
          ),
        ]
      : [],
    profile.skills.length
      ? [`Skills: ${profile.skills.map((skill) => skill.name).join(", ")}`]
      : [],
    profile.languages.length
      ? [
          `Languages: ${profile.languages
            .map((item) => `${item.name} (${item.level})`)
            .join(", ")}`,
        ]
      : [],
    profile.certifications.length
      ? [
          "Certifications:",
          ...profile.certifications.map(
            (item) => `- ${item.name}, ${item.issuer} (${item.date})`,
          ),
        ]
      : [],
  ];
  return sections
    .map((section) => section.filter(Boolean).join("\n"))
    .filter(Boolean)
    .join("\n\n");
}

/**
 * A short fingerprint of the facts: when it changes, texts written from the
 * old facts are out of date. FNV-1a, enough to notice an edit.
 */
export function factsFingerprint(profile: Profile): string {
  let hash = 0x811c9dc5;
  for (const char of profileFacts(profile)) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/** Numbers in a text, leaving out [ADD: …] placeholders. "1,200" is 1200. */
export function numbersIn(text: string): string[] {
  const outside = text.replace(/\[ADD:[^\]]*\]/g, " ");
  return [...outside.matchAll(/\d+(?:[.,]\d+)*/g)].map((match) => {
    const plain = match[0].replace(/,(?=\d{3}\b)/g, "").replace(",", ".");
    return String(Number(plain));
  });
}

/**
 * Numbers a draft uses that its sources do not contain: a percentage, a
 * count or a year that was made up. Empty when the draft is clean.
 */
export function inventedNumbers(draft: string, sources: string): string[] {
  const known = new Set(numbersIn(sources));
  return [...new Set(numbersIn(draft))].filter((value) => !known.has(value));
}
