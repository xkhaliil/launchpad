import { ArrowUpRight, Mail, MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { bricolage } from "./fonts";
import { accentStyle, Ext, LinkIcon, Portrait, type SiteProps } from "./shared";

/*
 * Split: a bold colour panel that holds the person (photo, name, links,
 * a numbered menu) beside a white page that holds the work. On narrow
 * screens the panel becomes the header.
 */

function Section({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6">
      <p className="flex items-center gap-3 text-sm font-semibold text-[var(--site)]">
        <span className="tabular-nums">{number}</span>
        <span className="h-px w-8 bg-[var(--site)]" />
        {title}
      </p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function SplitSite({ data, accent, idPrefix = "site-" }: SiteProps) {
  const id = (name: string) => `${idPrefix}${name}`;
  const sections = [
    data.summary && { id: id("about"), title: "About" },
    data.projects.length && { id: id("work"), title: "Work" },
    data.experiences.length && { id: id("experience"), title: "Experience" },
    data.educations.length && { id: id("education"), title: "Education" },
    data.skills.length && { id: id("skills"), title: "Skills" },
  ].filter((item): item is { id: string; title: string } => Boolean(item));
  const number = (id: string) =>
    String(sections.findIndex((item) => item.id === id) + 1).padStart(2, "0");

  return (
    <div
      style={accentStyle(accent)}
      className={`${bricolage.variable} @container font-[family-name:var(--font-site-bricolage)] text-[#141414] antialiased`}
    >
      <div className="@4xl:flex @4xl:items-start">
        <aside className="relative overflow-hidden bg-[var(--site)] p-7 text-white @2xl:p-10 @4xl:sticky @4xl:top-0 @4xl:flex @4xl:min-h-[44rem] @4xl:w-[38%] @4xl:flex-col @4xl:justify-between">
          <span
            aria-hidden
            className="absolute -top-24 -right-24 size-72 rounded-full border-[40px] border-white/[0.08]"
          />
          <div className="relative">
            <Portrait
              data={data}
              size={76}
              className="rounded-full bg-white/15 ring-4 ring-white/20"
              textClassName="text-2xl font-bold"
            />
            <h1 className="mt-8 text-5xl leading-[0.92] font-bold tracking-[-0.04em] @2xl:text-6xl">
              {data.first}
              {data.last ? <span className="block">{data.last}</span> : null}
            </h1>
            {data.headline ? (
              <p className="mt-5 max-w-xs text-lg leading-snug text-white/85">
                {data.headline}
              </p>
            ) : null}
            {data.location ? (
              <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-white/70">
                <MapPin className="size-4" aria-hidden />
                {data.location}
              </p>
            ) : null}

            {sections.length ? (
              <nav className="mt-10 hidden @4xl:block">
                <ul className="space-y-2">
                  {sections.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="group inline-flex items-center gap-3 text-sm text-white/70 transition-colors hover:text-white"
                      >
                        <span className="tabular-nums">{number(item.id)}</span>
                        <span className="h-px w-6 bg-white/40 transition-all group-hover:w-12 group-hover:bg-white" />
                        {item.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}
          </div>

          <div className="relative mt-10 flex flex-wrap items-center gap-2">
            {data.email ? (
              <Ext
                href={`mailto:${data.email}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[var(--site)]"
              >
                <Mail className="size-4" aria-hidden />
                Email me
              </Ext>
            ) : null}
            {data.links.map((link) => (
              <Ext
                key={link.label}
                href={link.href}
                label={link.label}
                className="grid size-11 place-items-center rounded-full border border-white/30 transition-colors hover:bg-white/15"
              >
                <LinkIcon link={link} />
              </Ext>
            ))}
          </div>
        </aside>

        <main className="space-y-20 bg-white p-7 py-14 @2xl:p-14 @4xl:flex-1">
          {data.summary ? (
            <Section
              id={id("about")}
              number={number(id("about"))}
              title="About"
            >
              <p className="text-2xl leading-snug font-medium tracking-tight @2xl:text-[1.9rem]">
                {data.summary}
              </p>
            </Section>
          ) : null}

          {data.projects.length ? (
            <Section id={id("work")} number={number(id("work"))} title="Work">
              <ul className="grid gap-4 @2xl:grid-cols-2">
                {data.projects.map((project) => (
                  <li
                    key={project.id}
                    className="group flex flex-col rounded-3xl border border-[#141414]/10 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--site)]/40 hover:shadow-[0_24px_50px_-28px_rgba(0,0,0,0.35)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-xl font-bold tracking-tight">
                        {project.name}
                      </h3>
                      {project.href ? (
                        <Ext
                          href={project.href}
                          label={`Open ${project.name}`}
                          className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--site)]/10 text-[var(--site)] transition-colors group-hover:bg-[var(--site)] group-hover:text-white"
                        >
                          <ArrowUpRight className="size-4" aria-hidden />
                        </Ext>
                      ) : null}
                    </div>
                    {project.description ? (
                      <p className="mt-2 text-[15px] leading-6 text-[#141414]/65">
                        {project.description}
                      </p>
                    ) : null}
                    {project.tech.length ? (
                      <p className="mt-auto pt-5 text-xs font-semibold tracking-wide text-[var(--site)] uppercase">
                        {project.tech.slice(0, 4).join(" · ")}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {[
            {
              key: "experience",
              title: "Experience",
              items: data.experiences.map((item) => ({
                id: item.id,
                title: item.title,
                place: item.company,
                period: item.period,
                bullets: item.bullets,
              })),
            },
            {
              key: "education",
              title: "Education",
              items: data.educations.map((item) => ({
                id: item.id,
                title: item.degree || "Studies",
                place: item.school,
                period: item.period,
                bullets: [] as string[],
              })),
            },
          ]
            .filter((group) => group.items.length > 0)
            .map((group) => (
              <Section
                key={group.key}
                id={id(group.key)}
                number={number(id(group.key))}
                title={group.title}
              >
                <ul className="border-l-2 border-[var(--site)]/20">
                  {group.items.map((item) => (
                    <li key={item.id} className="relative pb-8 pl-7 last:pb-0">
                      <span className="absolute top-1.5 -left-[7px] size-3 rounded-full border-2 border-white bg-[var(--site)]" />
                      <p className="text-xs font-semibold text-[#141414]/50 tabular-nums">
                        {item.period}
                      </p>
                      <p className="mt-1 text-lg font-bold tracking-tight">
                        {item.title}
                        <span className="font-medium text-[#141414]/55">
                          {" "}
                          — {item.place}
                        </span>
                      </p>
                      {item.bullets.length ? (
                        <ul className="mt-2 space-y-1 text-[15px] leading-6 text-[#141414]/65">
                          {item.bullets.slice(0, 3).map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </Section>
            ))}

          {data.skills.length ? (
            <Section
              id={id("skills")}
              number={number(id("skills"))}
              title="Skills"
            >
              <ul className="flex flex-wrap gap-2">
                {data.skills.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-full bg-[var(--site)]/[0.08] px-4 py-2 text-sm font-semibold text-[#141414]"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          <footer className="border-t border-[#141414]/10 pt-6 text-xs text-[#141414]/45">
            © {data.year} {data.name}
          </footer>
        </main>
      </div>
    </div>
  );
}
