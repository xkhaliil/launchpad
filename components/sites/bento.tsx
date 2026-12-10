import {
  ArrowUpRight,
  Briefcase,
  GraduationCap,
  Mail,
  MapPin,
} from "lucide-react";
import type { ReactNode } from "react";
import { jakarta } from "./fonts";
import { accentStyle, Ext, LinkIcon, Portrait, type SiteProps } from "./shared";

/*
 * Bento: everything at a glance, in tiles of different sizes. An intro
 * tile, a colour tile for the location, real counts, the stack, each
 * project as its own tile, and a dark contact tile to close.
 */

function Tile({
  className = "",
  surface = "bg-white ring-1 ring-black/[0.06]",
  children,
}: {
  className?: string;
  /** Background and edge; one set only, so they never compete. */
  surface?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-[1.75rem] p-6 ${surface} ${className}`}
    >
      {children}
    </div>
  );
}

const label = "text-xs font-semibold tracking-wide text-[#71717a] uppercase";

export function BentoSite({ data, accent }: SiteProps) {
  const counts = [
    { value: data.projects.length, label: "Projects" },
    { value: data.experiences.length, label: "Roles" },
    { value: data.skills.length, label: "Skills" },
  ].filter((item) => item.value > 0);

  return (
    <div
      style={accentStyle(accent)}
      className={`${jakarta.variable} @container bg-[#efefec] p-3 font-[family-name:var(--font-site-jakarta)] text-[#18181b] antialiased @2xl:p-8`}
    >
      <div className="mx-auto grid max-w-6xl gap-3 @2xl:grid-cols-4 @2xl:gap-4">
        {/* Introduction. */}
        <Tile className="@2xl:col-span-2 @2xl:row-span-2 @2xl:p-8">
          <div className="flex items-center justify-between">
            <Portrait
              data={data}
              size={64}
              className="rounded-2xl bg-[var(--site)]"
              textClassName="text-xl font-bold text-white"
            />
            {data.role ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-3 py-1 text-xs font-semibold text-[#166534]">
                <span className="size-1.5 animate-pulse rounded-full bg-[#22c55e] motion-reduce:animate-none" />
                Available
              </span>
            ) : null}
          </div>
          <h1 className="mt-8 text-4xl leading-[1.05] font-extrabold tracking-[-0.03em] @2xl:text-5xl">
            {data.name}
          </h1>
          {data.headline ? (
            <p className="mt-2 text-lg font-medium text-[var(--site)]">
              {data.headline}
            </p>
          ) : null}
          {data.summary ? (
            <p className="mt-5 text-[15px] leading-7 text-[#52525b]">
              {data.summary}
            </p>
          ) : null}
          {data.email ? (
            <Ext
              href={`mailto:${data.email}`}
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#18181b] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--site)]"
            >
              <Mail className="size-4" aria-hidden />
              Say hello
            </Ext>
          ) : null}
        </Tile>

        {/* Location. */}
        <Tile surface="bg-[var(--site)]" className="text-white">
          <svg
            aria-hidden
            viewBox="0 0 200 200"
            className="absolute -right-10 -bottom-10 size-44 opacity-25"
          >
            {Array.from({ length: 9 }, (_, row) =>
              Array.from({ length: 9 }, (_, column) => {
                const x = 20 + column * 20;
                const y = 20 + row * 20;
                const inside = (x - 100) ** 2 + (y - 100) ** 2 < 85 ** 2;
                return inside ? (
                  <circle
                    key={`${row}-${column}`}
                    cx={x}
                    cy={y}
                    r="3.2"
                    fill="white"
                  />
                ) : null;
              }),
            )}
          </svg>
          <MapPin className="size-5" aria-hidden />
          <p className="mt-10 text-xs font-semibold tracking-wide uppercase opacity-80">
            Based in
          </p>
          <p className="text-2xl leading-tight font-bold">
            {data.location || "Anywhere"}
          </p>
        </Tile>

        {/* Counts. */}
        <Tile>
          <p className={label}>At a glance</p>
          <dl className="mt-5 grid grid-cols-3 gap-2">
            {counts.map((item) => (
              <div key={item.label}>
                <dt className="sr-only">{item.label}</dt>
                <dd className="text-3xl font-extrabold tracking-tight">
                  {item.value}
                </dd>
                <p className="text-xs text-[#71717a]">{item.label}</p>
              </div>
            ))}
          </dl>
        </Tile>

        {/* Links. */}
        {data.links.length ? (
          <Tile className="@2xl:col-span-2">
            <p className={label}>Find me</p>
            <ul className="mt-3 divide-y divide-black/[0.06]">
              {data.links.map((link) => (
                <li key={link.label}>
                  <Ext
                    href={link.href}
                    className="group flex items-center gap-3 py-3 text-sm font-semibold"
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-[#f4f4f5]">
                      <LinkIcon link={link} />
                    </span>
                    <span className="flex-1">{link.display}</span>
                    <ArrowUpRight
                      className="size-4 text-[#a1a1aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--site)]"
                      aria-hidden
                    />
                  </Ext>
                </li>
              ))}
            </ul>
          </Tile>
        ) : null}

        {/* Projects: the first one large and tinted. */}
        {data.projects.map((project, index) => (
          <Tile
            key={project.id}
            surface={
              index === 0
                ? "bg-[color-mix(in_srgb,var(--site)_7%,white)] ring-1 ring-[var(--site)]/20"
                : undefined
            }
            className={`group flex flex-col ${
              index === 0
                ? "@2xl:col-span-2 @2xl:row-span-2 @2xl:p-8"
                : "@2xl:col-span-2"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className={label}>
                Project {String(index + 1).padStart(2, "0")}
              </p>
              {project.href ? (
                <Ext
                  href={project.href}
                  label={`Open ${project.name}`}
                  className="grid size-9 place-items-center rounded-full bg-white ring-1 ring-black/10 transition-colors group-hover:bg-[var(--site)] group-hover:text-white group-hover:ring-0"
                >
                  <ArrowUpRight className="size-4" aria-hidden />
                </Ext>
              ) : null}
            </div>
            <h2
              className={`mt-4 font-extrabold tracking-tight ${index === 0 ? "text-3xl" : "text-xl"}`}
            >
              {project.name}
            </h2>
            {project.description ? (
              <p className="mt-2 text-[15px] leading-6 text-[#52525b]">
                {project.description}
              </p>
            ) : null}
            {index === 0 && project.bullets.length ? (
              <ul className="mt-4 space-y-2 text-sm text-[#3f3f46]">
                {project.bullets.slice(0, 3).map((bullet) => (
                  <li key={bullet} className="flex gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--site)]" />
                    {bullet}
                  </li>
                ))}
              </ul>
            ) : null}
            {project.tech.length ? (
              <ul className="mt-auto flex flex-wrap gap-1.5 pt-5">
                {project.tech.map((tech) => (
                  <li
                    key={tech}
                    className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold ring-1 ring-black/[0.08]"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            ) : null}
          </Tile>
        ))}

        {/* Stack. */}
        {data.skills.length ? (
          <Tile className="@2xl:col-span-2">
            <p className={label}>Stack</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {data.skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-xl bg-[#f4f4f5] px-3 py-1.5 text-sm font-semibold"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </Tile>
        ) : null}

        {/* Experience and education, each under its own label. */}
        {data.experiences.length || data.educations.length ? (
          <Tile className="@2xl:col-span-2">
            {data.experiences.length ? (
              <p className={label}>Experience</p>
            ) : null}
            <ul className="mt-3 divide-y divide-black/[0.06]">
              {data.experiences.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <Briefcase
                    className="size-4 shrink-0 text-[var(--site)]"
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{item.title}</p>
                    <p className="truncate text-xs text-[#71717a]">
                      {item.company}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-[#71717a] tabular-nums">
                    {item.period}
                  </span>
                </li>
              ))}
            </ul>
            {data.educations.length ? (
              <p
                className={`${label} ${data.experiences.length ? "mt-5" : ""}`}
              >
                Education
              </p>
            ) : null}
            <ul className="mt-3 divide-y divide-black/[0.06]">
              {data.educations.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <GraduationCap
                    className="size-4 shrink-0 text-[var(--site)]"
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">
                      {item.degree || item.school}
                    </p>
                    <p className="truncate text-xs text-[#71717a]">
                      {item.school}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-[#71717a] tabular-nums">
                    {item.period}
                  </span>
                </li>
              ))}
            </ul>
          </Tile>
        ) : null}

        {/* Contact. */}
        <Tile
          surface="bg-[#18181b]"
          className="text-white @2xl:col-span-4 @2xl:flex @2xl:items-center @2xl:justify-between @2xl:p-8"
        >
          <div>
            <p className="text-xs font-semibold tracking-wide text-white/50 uppercase">
              What&apos;s next
            </p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight">
              Let&apos;s build something good.
            </p>
          </div>
          {data.email ? (
            <Ext
              href={`mailto:${data.email}`}
              className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-[var(--site)] px-6 text-sm font-semibold @2xl:mt-0"
            >
              {data.email}
              <ArrowUpRight className="size-4" aria-hidden />
            </Ext>
          ) : null}
        </Tile>
      </div>
      <p className="mt-6 text-center text-xs text-[#71717a]">
        © {data.year} {data.name}
      </p>
    </div>
  );
}
