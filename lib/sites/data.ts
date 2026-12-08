import { initials } from "@/lib/core/avatar";
import type { Profile, SkillCategory } from "@/lib/core/types";
import { demoNow } from "@/lib/state/clock";

/*
 * What every website template draws, prepared once from the profile: only
 * the student's own facts, tidied for display. Empty sections stay empty,
 * so a template simply leaves them out.
 */

export type SiteLink = { label: string; href: string; display: string };

export type SiteData = {
  name: string;
  first: string;
  last: string;
  initials: string;
  headline: string;
  role: string;
  location: string;
  summary: string;
  email: string;
  phone: string;
  photo: string | null;
  links: SiteLink[];
  projects: {
    id: string;
    name: string;
    description: string;
    tech: string[];
    bullets: string[];
    href: string | null;
    repo: string | null;
    live: string | null;
  }[];
  experiences: {
    id: string;
    title: string;
    company: string;
    location: string;
    period: string;
    startYear: string;
    current: boolean;
    bullets: string[];
  }[];
  educations: {
    id: string;
    school: string;
    degree: string;
    period: string;
    startYear: string;
    grade: string;
  }[];
  skills: string[];
  skillGroups: { label: string; items: string[] }[];
  languages: { name: string; level: string }[];
  certifications: { name: string; issuer: string; date: string }[];
  year: number;
};

const MONTHS = [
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

export function month(value: string | null): string {
  if (!value) return "Present";
  const [year, number] = value.split("-").map(Number);
  return number >= 1 && number <= 12 ? `${MONTHS[number - 1]} ${year}` : value;
}

const period = (start: string, end: string | null) =>
  `${month(start)} – ${month(end)}`;

const GROUPS: Record<SkillCategory, string> = {
  language: "Languages",
  framework: "Frameworks",
  tool: "Tools",
  cloud: "Cloud",
  other: "Other",
};

/** A link as the student typed it ("github.com/ada", "ada", a full URL). */
function toLink(
  label: string,
  value: string | undefined,
  base?: string,
): SiteLink | null {
  const raw = value?.trim();
  if (!raw) return null;
  let href = raw;
  if (!/^https?:\/\//i.test(href)) {
    href =
      base && !raw.includes(".")
        ? `${base}${raw.replace(/^@/, "")}`
        : `https://${raw}`;
  }
  try {
    const url = new URL(href);
    const display = `${url.hostname.replace(/^www\./, "")}${url.pathname.replace(/\/$/, "")}`;
    return { label, href: url.toString(), display };
  } catch {
    return null;
  }
}

const safeUrl = (value?: string) => toLink("", value)?.href ?? null;

export function siteData(
  profile: Profile,
  photo: string | null = null,
): SiteData {
  const name = profile.fullName.trim() || "Your Name";
  const words = name.split(/\s+/);
  const skills = profile.skills.map((skill) => skill.name).filter(Boolean);

  return {
    name,
    first: words[0],
    last: words.length > 1 ? words.slice(1).join(" ") : "",
    initials: initials(name),
    headline: profile.headline.trim() || profile.targetRole.trim(),
    role: profile.targetRole.trim(),
    location: profile.location.trim(),
    summary: profile.summary.trim(),
    email: profile.email.trim(),
    phone: profile.phone.trim(),
    photo,
    links: [
      toLink("GitHub", profile.links.github, "https://github.com/"),
      toLink(
        "LinkedIn",
        profile.links.linkedin,
        "https://www.linkedin.com/in/",
      ),
      toLink("Website", profile.links.website),
    ].filter((link): link is SiteLink => link !== null),
    projects: profile.projects
      .filter((project) => project.name.trim())
      .map((project) => {
        const repo = safeUrl(project.repoUrl);
        const live = safeUrl(project.liveUrl);
        return {
          id: project.id,
          name: project.name.trim(),
          description: project.description.trim(),
          tech: project.tech.filter(Boolean),
          bullets: project.bullets.filter((bullet) => bullet.trim()),
          href: live ?? repo,
          repo,
          live,
        };
      }),
    experiences: profile.experiences
      .filter((item) => item.title.trim() || item.company.trim())
      .map((item) => ({
        id: item.id,
        title: item.title.trim(),
        company: item.company.trim(),
        location: item.location.trim(),
        period: period(item.start, item.end),
        startYear: item.start.slice(0, 4),
        current: item.end === null,
        bullets: item.bullets.filter((bullet) => bullet.trim()),
      })),
    educations: profile.educations
      .filter((item) => item.school.trim())
      .map((item) => ({
        id: item.id,
        school: item.school.trim(),
        degree: [item.degree, item.field].filter(Boolean).join(" in ").trim(),
        period: period(item.start, item.end),
        startYear: item.start.slice(0, 4),
        grade: item.grade?.trim() ?? "",
      })),
    skills,
    skillGroups: (Object.keys(GROUPS) as SkillCategory[])
      .map((category) => ({
        label: GROUPS[category],
        items: profile.skills
          .filter((skill) => skill.category === category && skill.name)
          .map((skill) => skill.name),
      }))
      .filter((group) => group.items.length > 0),
    languages: profile.languages.filter((item) => item.name.trim()),
    certifications: profile.certifications
      .filter((item) => item.name.trim())
      .map((item) => ({
        name: item.name,
        issuer: item.issuer,
        date: month(item.date || null),
      })),
    // The real year in the browser; a fixed one while Next pre-renders.
    year: new Date(demoNow()).getFullYear(),
  };
}

/** A colour readable on a dark page: very dark accents become light. */
export function accentOnDark(accent: string): string {
  const hex = accent.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return accent;
  const [r, g, b] = [0, 2, 4].map(
    (i) => parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.12 ? "#e7e2d9" : accent;
}

/** A short stable hash, e.g. for the Terminal template's commit ids. */
export function shortHash(value: string): string {
  let hash = 0x811c9dc5;
  for (const char of value) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0").slice(0, 7);
}
