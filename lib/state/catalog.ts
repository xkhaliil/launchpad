/*
 * Fixed lists the app is built around (not user data): the documents a
 * German application asks for, the LinkedIn fields, website templates and
 * accent colours.
 */

export type DocType =
  "degree" | "transcript" | "reference" | "certificate" | "language" | "visa";

export type DocSpec = {
  type: DocType;
  label: string;
  description: string;
  required: boolean;
  /** Only shown when the student marks themselves as non-EU. */
  nonEuOnly?: boolean;
};

export const docSpecs: DocSpec[] = [
  {
    type: "degree",
    label: "Degree certificate",
    description: "Or proof of enrolment if you have not graduated yet.",
    required: true,
  },
  {
    type: "transcript",
    label: "Transcript of records",
    description: "Your latest grades.",
    required: true,
  },
  {
    type: "reference",
    label: "Reference letter",
    description: "Arbeitszeugnis from an internship or job.",
    required: true,
  },
  {
    type: "certificate",
    label: "Certificates",
    description: "Courses and certifications.",
    required: false,
  },
  {
    type: "language",
    label: "Language certificate",
    description: "For example Goethe, TestDaF or IELTS.",
    required: false,
  },
  {
    type: "visa",
    label: "Visa or work permit",
    description: "Only needed outside the EU.",
    required: true,
    nonEuOnly: true,
  },
];

/** Standard file name: Lastname_Firstname_Type.pdf (plan.md, section 6.7). */
export function standardFileName(
  fullName: string,
  label: string,
  extension = "pdf",
): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1] : "";
  const type = label.split(" ")[0];
  const base = [last, first, type].filter(Boolean).join("_") || type;
  return `${base}.${extension}`;
}

/** The private storage bucket for uploaded documents. */
export const DOCUMENTS_BUCKET = "documents";

export const LINKEDIN_FIELDS = [
  "headline",
  "about",
  "experience",
  "skills",
  "url",
  "banner",
  "photo",
] as const;

export type LinkedinField = (typeof LINKEDIN_FIELDS)[number];

/**
 * The website designs (components/sites/). The ids are what is stored; the
 * first five keep their old ids so earlier choices still load.
 */
export const WEBSITE_TEMPLATES = [
  {
    id: "minimal",
    name: "Editorial",
    description: "Big serif type, quiet and confident.",
  },
  {
    id: "developer",
    name: "Terminal",
    description: "Your profile as a terminal session.",
  },
  {
    id: "studio",
    name: "Studio",
    description: "Bold and brutalist, hard to miss.",
  },
  {
    id: "classic",
    name: "Magazine",
    description: "A newspaper feature about you.",
  },
  {
    id: "timeline",
    name: "Timeline",
    description: "Your path, step by step.",
  },
  {
    id: "cards",
    name: "Bento",
    description: "Everything at a glance, in tiles.",
  },
  {
    id: "aurora",
    name: "Aurora",
    description: "Dark and glowing, startup polish.",
  },
  {
    id: "resume",
    name: "Résumé",
    description: "A clean paper CV, recruiter-ready.",
  },
  {
    id: "split",
    name: "Split",
    description: "A bold colour panel beside your work.",
  },
] as const;

export type WebsiteTemplate = (typeof WEBSITE_TEMPLATES)[number]["id"];

export const ACCENT_COLOURS = [
  "#c2410c",
  "#1d4ed8",
  "#047857",
  "#7c3aed",
  "#1a1613",
];
