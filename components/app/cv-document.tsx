import type { CSSProperties, ReactNode } from "react";
import {
  contactParts,
  type CvOptions,
  type CvSectionId,
  formatMonth,
  range,
  SECTION_NAMES,
  skillGroups,
  visibleSections,
} from "@/lib/core/cv-layout";
import type { Profile } from "@/lib/core/types";

export { type CvOptions, defaultCvOptions } from "@/lib/core/cv-layout";

/**
 * The CV itself, following the ATS-safe rules in plan.md, section 6.2: one
 * column, no tables or icons, contact details in the body, standard section
 * headings, a standard font, one date format, plain bullets. Templates
 * change the type and colour, never that structure.
 */
export function CvDocument({
  profile,
  options,
  marks,
}: {
  profile: Profile;
  options: CvOptions;
  /** Problems per bullet, highlighted on screen (never printed). */
  marks?: Record<string, string[]>;
}) {
  const t = options.template;
  const compact = t === "compact";
  const accent =
    t === "modern" || t === "technical" ? options.colour : "#000000";
  const base =
    (compact ? 11 : 12) *
    (options.size === "small" ? 0.92 : options.size === "large" ? 1.08 : 1);
  const font =
    options.font === "serif"
      ? 'Georgia, "Times New Roman", serif'
      : "Arial, Helvetica, sans-serif";
  const gap = compact ? "mt-3" : "mt-[1.1em]";
  const contact = contactParts(profile);
  const centred = t === "elegant";

  const heading = (id: CvSectionId) => {
    const text = SECTION_NAMES[id];
    if (t === "elegant") {
      return (
        <h3 className="border-y border-black/25 py-[0.15em] text-center text-[0.86em] tracking-[0.22em] uppercase">
          {text}
        </h3>
      );
    }
    if (t === "technical") {
      return (
        <h3
          className="border-l-[3px] pl-[0.5em] text-[0.92em] font-bold tracking-[0.06em] uppercase"
          style={{ borderColor: accent, color: accent }}
        >
          {text}
        </h3>
      );
    }
    if (t === "modern") {
      return (
        <h3
          className="border-b pb-[0.15em] text-[0.9em] font-bold tracking-[0.1em] uppercase"
          style={{ color: accent, borderColor: `${accent}55` }}
        >
          {text}
        </h3>
      );
    }
    return (
      <h3 className="border-b border-black/70 pb-[0.1em] text-[0.92em] font-bold tracking-[0.08em] uppercase">
        {text}
      </h3>
    );
  };

  const bulletList = (bullets: string[]) => {
    const filled = bullets.map((bullet) => bullet.trim()).filter(Boolean);
    if (filled.length === 0) return null;
    return (
      <ul className="mt-[0.2em] list-disc pl-[1.3em] marker:text-(--cv-accent)">
        {filled.map((bullet, index) => {
          const problems = marks?.[bullet];
          return (
            <li key={index}>
              {problems ? (
                <span
                  title={problems.join("\n")}
                  className="rounded-[2px] bg-[#fff4d6] underline decoration-[#d97706] decoration-wavy decoration-1 underline-offset-[3px] print:bg-transparent print:no-underline"
                >
                  {bullet}
                </span>
              ) : (
                bullet
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  const entryHead = (left: ReactNode, right: string) => (
    <p className="flex flex-wrap justify-between gap-x-3">
      <span>{left}</span>
      <span className="shrink-0 whitespace-nowrap">{right}</span>
    </p>
  );

  const sections: Record<CvSectionId, () => ReactNode> = {
    summary: () => <p className="mt-[0.35em]">{profile.summary}</p>,
    skills: () =>
      options.skills === "grouped" ? (
        <div className="mt-[0.35em] space-y-[0.1em]">
          {skillGroups(profile.skills).map(([group, names]) => (
            <p key={group}>
              <span className="font-bold">{group}:</span> {names.join(", ")}
            </p>
          ))}
        </div>
      ) : (
        <p className="mt-[0.35em]">
          {profile.skills.map((skill) => skill.name).join(", ")}
        </p>
      ),
    experience: () =>
      profile.experiences.map((item) => (
        <div key={item.id} className="mt-[0.5em]">
          {entryHead(
            <>
              <span className="font-bold">{item.title}</span>
              {item.company ? `, ${item.company}` : ""}
              {item.location ? `, ${item.location}` : ""}
            </>,
            range(item.start, item.end),
          )}
          {bulletList(item.bullets)}
        </div>
      )),
    projects: () =>
      profile.projects.map((item) => (
        <div key={item.id} className="mt-[0.5em]">
          <p>
            <span className="font-bold">{item.name}</span>
            {item.tech.length > 0 ? ` (${item.tech.join(", ")})` : ""}
            {item.repoUrl || item.liveUrl
              ? ` | ${item.repoUrl || item.liveUrl}`
              : ""}
          </p>
          {item.description ? <p>{item.description}</p> : null}
          {bulletList(item.bullets)}
        </div>
      )),
    education: () =>
      profile.educations.map((item) => (
        <div key={item.id} className="mt-[0.5em]">
          {entryHead(
            <>
              <span className="font-bold">
                {[item.degree, item.field].filter(Boolean).join(" ")}
              </span>
              , {item.school}
              {item.grade ? ` (grade ${item.grade})` : ""}
            </>,
            range(item.start, item.end),
          )}
        </div>
      )),
    certifications: () =>
      profile.certifications.map((item) => (
        <p key={item.id} className="mt-[0.35em]">
          {item.name}, {item.issuer}, {formatMonth(item.date)}
        </p>
      )),
    languages: () => (
      <p className="mt-[0.35em]">
        {profile.languages
          .map((language) =>
            language.level
              ? `${language.name} (${language.level})`
              : language.name,
          )
          .join(", ")}
      </p>
    ),
  };

  return (
    <article
      aria-label="CV preview"
      // Paper: the same in both themes, as it prints.
      data-theme="light"
      className={`bg-white text-black ${compact ? "leading-[1.35]" : "leading-[1.45]"}`}
      style={
        {
          fontFamily: font,
          fontSize: `${base}px`,
          "--cv-accent": accent,
        } as CSSProperties
      }
    >
      <header className={centred ? "text-center" : ""}>
        <h2
          className={`leading-tight ${
            t === "elegant"
              ? "text-[2em] tracking-[0.04em]"
              : t === "modern"
                ? "text-[2.15em] font-bold tracking-[-0.01em]"
                : "text-[1.85em] font-bold"
          }`}
          style={t === "modern" ? { color: accent } : undefined}
        >
          {profile.fullName}
        </h2>
        {profile.headline ? (
          <p
            className="text-[1.08em]"
            style={t === "technical" ? { color: accent } : undefined}
          >
            {profile.headline}
          </p>
        ) : null}
        {contact.length > 0 ? (
          <p className="mt-[0.3em] text-[0.92em] wrap-break-word">
            {contact.join(t === "modern" || t === "elegant" ? "  ·  " : " | ")}
          </p>
        ) : null}
      </header>

      {visibleSections(profile, options).map((id) => (
        <section key={id} className={gap}>
          {heading(id)}
          {sections[id]()}
        </section>
      ))}
    </article>
  );
}
