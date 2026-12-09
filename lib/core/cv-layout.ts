import type { Profile, Skill, SkillCategory } from "./types";

/*
 * How the CV is laid out (template, sections, order), its plain text in the
 * same order as the page, and a reader that parses that text back the way an
 * applicant tracking system (ATS) would. Pure functions: the page
 * (components/app/cv-document.tsx), the exports and the ATS check share them.
 */

export type CvTemplate =
  "classic" | "modern" | "elegant" | "technical" | "compact";

export type CvSectionId =
  | "summary"
  | "skills"
  | "experience"
  | "projects"
  | "education"
  | "certifications"
  | "languages";

export type CvOptions = {
  template: CvTemplate;
  /** Headings and name colour, where the template uses one. */
  colour: string;
  font: "sans" | "serif";
  size: "small" | "normal" | "large";
  page: "a4" | "letter";
  /** Skills on one line, or by kind ("Frameworks: React, Next.js"). */
  skills: "line" | "grouped";
  order: CvSectionId[];
  hidden: CvSectionId[];
};

/** Standard headings: the words every ATS looks for. */
export const SECTION_NAMES: Record<CvSectionId, string> = {
  summary: "Summary",
  skills: "Skills",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
  languages: "Languages",
};

export const DEFAULT_ORDER: CvSectionId[] = [
  "summary",
  "skills",
  "experience",
  "projects",
  "education",
  "certifications",
  "languages",
];

export const CV_TEMPLATES: {
  id: CvTemplate;
  name: string;
  note: string;
  font: CvOptions["font"];
}[] = [
  {
    id: "classic",
    name: "Classic",
    note: "Black and white, ruled headings",
    font: "sans",
  },
  {
    id: "modern",
    name: "Modern",
    note: "Your colour on the name and headings",
    font: "sans",
  },
  {
    id: "elegant",
    name: "Elegant",
    note: "Serif, centred, quietly formal",
    font: "serif",
  },
  {
    id: "technical",
    name: "Technical",
    note: "Skills by kind, projects first",
    font: "sans",
  },
  {
    id: "compact",
    name: "Compact",
    note: "Tighter, for a lot on one page",
    font: "sans",
  },
];

export const defaultCvOptions: CvOptions = {
  template: "classic",
  colour: "#1d4ed8",
  font: "sans",
  size: "normal",
  page: "a4",
  skills: "line",
  order: DEFAULT_ORDER,
  hidden: [],
};

/** A template's own defaults, keeping the student's colour and page size. */
export function withTemplate(
  options: CvOptions,
  template: CvTemplate,
): CvOptions {
  const font =
    CV_TEMPLATES.find((item) => item.id === template)?.font ?? "sans";
  if (template === "technical") {
    return {
      ...options,
      template,
      font,
      skills: "grouped",
      order: [
        "summary",
        "skills",
        "projects",
        "experience",
        "education",
        "certifications",
        "languages",
      ],
    };
  }
  return { ...options, template, font, skills: "line", order: DEFAULT_ORDER };
}

/** "2025-03" → "Mar 2025"; null → "Present". */
export function formatMonth(value: string | null): string {
  if (!value) return "Present";
  const [year, month] = value.split("-").map(Number);
  const names = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return month >= 1 && month <= 12 ? `${names[month - 1]} ${year}` : value;
}

export const range = (start: string, end: string | null) =>
  `${formatMonth(start)} – ${formatMonth(end)}`;

const GROUP_NAMES: Record<SkillCategory, string> = {
  language: "Programming languages",
  framework: "Frameworks",
  tool: "Tools",
  cloud: "Cloud",
  other: "Other",
};

/** Skills by kind, in a fixed order, kinds without skills left out. */
export function skillGroups(skills: Skill[]): [string, string[]][] {
  return (Object.keys(GROUP_NAMES) as SkillCategory[])
    .map((category): [string, string[]] => [
      GROUP_NAMES[category],
      skills
        .filter((skill) => skill.category === category)
        .map((skill) => skill.name),
    ])
    .filter(([, names]) => names.length > 0);
}

const filled = (bullets: string[]) => bullets.filter((bullet) => bullet.trim());

/** The sections the page shows, in order: chosen, not hidden, not empty. */
export function visibleSections(
  profile: Profile,
  options: CvOptions,
): CvSectionId[] {
  const has: Record<CvSectionId, boolean> = {
    summary: profile.summary.trim() !== "",
    skills: profile.skills.length > 0,
    experience: profile.experiences.length > 0,
    projects: profile.projects.length > 0,
    education: profile.educations.length > 0,
    certifications: profile.certifications.length > 0,
    languages: profile.languages.length > 0,
  };
  const order = [
    ...options.order,
    ...DEFAULT_ORDER.filter((id) => !options.order.includes(id)),
  ];
  return order.filter((id) => has[id] && !options.hidden.includes(id));
}

/** The contact line, in the order the page shows it. */
export function contactParts(profile: Profile): string[] {
  return [
    profile.email,
    profile.phone,
    profile.location,
    profile.links.github,
    profile.links.linkedin,
    profile.links.website,
  ]
    .map((part) => (part ?? "").trim())
    .filter(Boolean);
}

/**
 * The CV as plain text, in the page's order: what an ATS extracts from a
 * well-made PDF, and what "Copy as text" gives for application forms.
 */
export function cvPlainText(
  profile: Profile,
  options: CvOptions = defaultCvOptions,
): string {
  const lines: string[] = [profile.fullName.trim()];
  if (profile.headline.trim()) lines.push(profile.headline.trim());
  const contact = contactParts(profile);
  if (contact.length) lines.push(contact.join(" | "));

  for (const id of visibleSections(profile, options)) {
    lines.push("", SECTION_NAMES[id].toUpperCase());
    if (id === "summary") lines.push(profile.summary.trim());
    if (id === "skills") {
      if (options.skills === "grouped") {
        for (const [group, names] of skillGroups(profile.skills)) {
          lines.push(`${group}: ${names.join(", ")}`);
        }
      } else {
        lines.push(profile.skills.map((skill) => skill.name).join(", "));
      }
    }
    if (id === "experience") {
      for (const item of profile.experiences) {
        lines.push(
          [`${item.title}, ${item.company}`, item.location]
            .filter(Boolean)
            .join(", "),
          range(item.start, item.end),
          ...filled(item.bullets).map((bullet) => `- ${bullet.trim()}`),
        );
      }
    }
    if (id === "projects") {
      for (const item of profile.projects) {
        const tech = item.tech.length ? ` (${item.tech.join(", ")})` : "";
        const link = item.repoUrl || item.liveUrl;
        lines.push(`${item.name}${tech}${link ? ` | ${link}` : ""}`);
        if (item.description.trim()) lines.push(item.description.trim());
        lines.push(
          ...filled(item.bullets).map((bullet) => `- ${bullet.trim()}`),
        );
      }
    }
    if (id === "education") {
      for (const item of profile.educations) {
        lines.push(
          `${[item.degree, item.field].filter(Boolean).join(" ")}, ${item.school}${item.grade ? ` (grade ${item.grade})` : ""}`,
          range(item.start, item.end),
        );
      }
    }
    if (id === "certifications") {
      for (const item of profile.certifications) {
        lines.push(`${item.name}, ${item.issuer}, ${formatMonth(item.date)}`);
      }
    }
    if (id === "languages") {
      lines.push(
        profile.languages
          .map((language) =>
            language.level
              ? `${language.name} (${language.level})`
              : language.name,
          )
          .join(", "),
      );
    }
  }
  return lines.join("\n").trim();
}

/* ------------------------------------------------------ the ATS reader --- */

export type ParsedCv = {
  name: string;
  email: string | null;
  phone: string | null;
  links: string[];
  /** Headings recognised, in order. */
  sections: string[];
  /** Entries with a date range, per section. */
  positions: { title: string; dates: string }[];
  education: { title: string; dates: string }[];
  skills: string[];
  words: number;
};

const HEADINGS = new Map<string, string>([
  ["summary", "Summary"],
  ["profile", "Summary"],
  ["about", "Summary"],
  ["skills", "Skills"],
  ["technical skills", "Skills"],
  ["experience", "Experience"],
  ["work experience", "Experience"],
  ["employment", "Experience"],
  ["projects", "Projects"],
  ["education", "Education"],
  ["certifications", "Certifications"],
  ["languages", "Languages"],
]);

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE = /\+?\d[\d\s().-]{5,}\d/;
const LINK =
  /\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/[^\s|,]*)?/gi;
const DATES =
  /^(?:[A-Z][a-z]{2} \d{4}|\d{1,2}\/\d{4}|\d{4}(?:-\d{2})?)\s*[–-]\s*(?:Present|Current|Now|[A-Z][a-z]{2} \d{4}|\d{1,2}\/\d{4}|\d{4}(?:-\d{2})?)$/;

/**
 * Reads CV text the way a simple ATS does: the first line is the name,
 * contact details by pattern, known headings as sections, a date line under
 * a title as an entry.
 */
export function readCv(text: string): ParsedCv {
  const lines = text.split("\n").map((line) => line.trim());
  const name = lines.find(Boolean) ?? "";
  const head = lines.slice(0, 6).join(" ");
  const email = head.match(EMAIL)?.[0] ?? null;
  const phoneMatch = head.replace(EMAIL, " ").match(PHONE)?.[0] ?? null;
  const phone =
    phoneMatch && phoneMatch.replace(/\D/g, "").length >= 7
      ? phoneMatch.trim()
      : null;
  const links = [...head.replace(EMAIL, " ").matchAll(LINK)]
    .map((match) => match[0])
    .filter((link) => /\//.test(link) || /^www\./.test(link));

  const sections: string[] = [];
  const positions: ParsedCv["positions"] = [];
  const education: ParsedCv["education"] = [];
  const skills: string[] = [];
  let current = "";
  lines.forEach((line, index) => {
    const heading = HEADINGS.get(line.toLowerCase());
    if (heading && line === line.toUpperCase()) {
      sections.push(heading);
      current = heading;
      return;
    }
    if (DATES.test(line) && index > 0) {
      const entry = { title: lines[index - 1], dates: line };
      if (current === "Experience") positions.push(entry);
      if (current === "Education") education.push(entry);
    }
    if (current === "Skills" && line) {
      skills.push(
        ...line
          .replace(/^[^:]{1,30}:\s*/, "")
          .split(/,\s*/)
          .map((skill) => skill.trim())
          .filter(Boolean),
      );
    }
  });
  const words = text
    .split(/\s+/)
    .filter((word) => /[A-Za-z0-9]/.test(word)).length;
  return {
    name,
    email,
    phone,
    links,
    sections,
    positions,
    education,
    skills,
    words,
  };
}
