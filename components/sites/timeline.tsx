import {
  ArrowUpRight,
  Briefcase,
  GraduationCap,
  Mail,
  MapPin,
} from "lucide-react";
import { manrope } from "./fonts";
import { accentStyle, Ext, LinkIcon, Portrait, type SiteProps } from "./shared";

/*
 * Timeline: the student's path, step by step. A centred introduction, then
 * work and studies on one vertical line, alternating sides on wide
 * screens, with the year beside each step.
 */

export function TimelineSite({ data, accent }: SiteProps) {
  const steps = [
    ...data.experiences.map((item) => ({
      id: item.id,
      kind: "work" as const,
      year: item.startYear,
      title: item.title,
      place: item.company,
      period: item.period,
      bullets: item.bullets,
      current: item.current,
    })),
    ...data.educations.map((item) => ({
      id: item.id,
      kind: "study" as const,
      year: item.startYear,
      title: item.degree || "Studies",
      place: item.school,
      period: item.period,
      bullets: item.grade ? [`Grade: ${item.grade}`] : [],
      current: false,
    })),
  ].sort((a, b) => b.year.localeCompare(a.year));

  return (
    <div
      style={accentStyle(accent)}
      className={`${manrope.variable} @container bg-white bg-[radial-gradient(#e7e5e4_1px,transparent_1px)] [background-size:22px_22px] font-[family-name:var(--font-site-manrope)] text-[#18181b] antialiased`}
    >
      <div className="mx-auto max-w-5xl px-5 py-14 @2xl:px-10 @2xl:py-20">
        <header className="text-center">
          <Portrait
            data={data}
            size={104}
            className="mx-auto rounded-full bg-[var(--site)] ring-8 ring-[var(--site)]/12"
            textClassName="text-3xl font-extrabold text-white"
          />
          <h1 className="mt-7 text-4xl font-extrabold tracking-[-0.03em] @2xl:text-6xl">
            {data.name}
          </h1>
          {data.headline ? (
            <p className="mx-auto mt-3 max-w-xl text-lg text-[#52525b]">
              {data.headline}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
            {data.location ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f4f4f5] px-3 py-1.5 text-[#52525b]">
                <MapPin className="size-3.5" aria-hidden />
                {data.location}
              </span>
            ) : null}
            {data.role ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--site)]/10 px-3 py-1.5 font-semibold text-[var(--site)]">
                <span className="size-1.5 rounded-full bg-[var(--site)]" />
                Open to {data.role.toLowerCase()} roles
              </span>
            ) : null}
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            {data.email ? (
              <Ext
                href={`mailto:${data.email}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--site)] px-5 text-sm font-bold text-white shadow-[0_10px_30px_-10px_var(--site)] transition-transform hover:-translate-y-0.5"
              >
                <Mail className="size-4" aria-hidden />
                Get in touch
              </Ext>
            ) : null}
            {data.links.map((link) => (
              <Ext
                key={link.label}
                href={link.href}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[#e4e4e7] bg-white px-5 text-sm font-semibold transition-colors hover:border-[#a1a1aa]"
              >
                <LinkIcon link={link} />
                {link.label}
              </Ext>
            ))}
          </div>
          {data.summary ? (
            <p className="mx-auto mt-10 max-w-2xl text-[17px] leading-8 text-[#3f3f46]">
              {data.summary}
            </p>
          ) : null}
        </header>

        {steps.length ? (
          <section className="mt-20">
            <p className="text-center text-xs font-bold tracking-[0.2em] text-[var(--site)] uppercase">
              The journey
            </p>
            <h2 className="mt-2 text-center text-3xl font-extrabold tracking-tight">
              Experience &amp; education
            </h2>

            <ol className="relative mt-12">
              {/* The line: on the left on narrow pages, centred on wide ones. */}
              <span
                aria-hidden
                className="absolute top-2 bottom-2 left-[15px] w-0.5 bg-gradient-to-b from-[var(--site)] via-[#e4e4e7] to-transparent @2xl:left-1/2 @2xl:-translate-x-1/2"
              />
              {steps.map((step, index) => {
                const right = index % 2 === 1;
                const Icon = step.kind === "work" ? Briefcase : GraduationCap;
                return (
                  <li
                    key={step.id}
                    className="relative mb-10 pl-12 last:mb-0 @2xl:grid @2xl:grid-cols-2 @2xl:gap-14 @2xl:pl-0"
                  >
                    <span
                      aria-hidden
                      className="absolute top-1 left-0 grid size-8 place-items-center rounded-full border-4 border-white bg-[var(--site)] text-white shadow-sm @2xl:left-1/2 @2xl:-translate-x-1/2"
                    >
                      <Icon className="size-3.5" />
                    </span>
                    <div
                      className={`hidden pt-1.5 text-5xl font-extrabold tracking-tighter text-[#18181b]/[0.07] @2xl:block ${
                        right ? "text-right" : "order-2"
                      }`}
                    >
                      {step.year}
                    </div>
                    <div
                      className={`rounded-2xl border border-[#e4e4e7] bg-white p-5 shadow-[0_8px_30px_-16px_rgba(0,0,0,0.25)] ${
                        right ? "" : "@2xl:order-1"
                      }`}
                    >
                      <p className="flex items-center gap-2 text-xs font-bold text-[var(--site)]">
                        {step.period}
                        {step.current ? (
                          <span className="rounded-full bg-[var(--site)]/10 px-2 py-0.5">
                            Now
                          </span>
                        ) : null}
                      </p>
                      <h3 className="mt-1.5 text-lg leading-snug font-extrabold">
                        {step.title}
                      </h3>
                      <p className="text-sm font-semibold text-[#71717a]">
                        {step.place}
                      </p>
                      {step.bullets.length ? (
                        <ul className="mt-3 space-y-1.5 text-sm leading-6 text-[#52525b]">
                          {step.bullets.slice(0, 3).map((bullet) => (
                            <li key={bullet} className="flex gap-2">
                              <span className="mt-2.5 size-1 shrink-0 rounded-full bg-[var(--site)]" />
                              {bullet}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}

        {data.projects.length ? (
          <section className="mt-24">
            <p className="text-center text-xs font-bold tracking-[0.2em] text-[var(--site)] uppercase">
              Built along the way
            </p>
            <h2 className="mt-2 text-center text-3xl font-extrabold tracking-tight">
              Projects
            </h2>
            <ul className="mt-10 grid gap-4 @2xl:grid-cols-2">
              {data.projects.map((project) => (
                <li
                  key={project.id}
                  className="group relative overflow-hidden rounded-2xl border border-[#e4e4e7] bg-white p-6 transition-shadow hover:shadow-[0_20px_40px_-20px_rgba(0,0,0,0.3)]"
                >
                  <span className="absolute inset-x-0 top-0 h-1 bg-[var(--site)]" />
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-extrabold">{project.name}</h3>
                    {project.href ? (
                      <Ext
                        href={project.href}
                        label={`Open ${project.name}`}
                        className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f4f4f5] transition-colors group-hover:bg-[var(--site)] group-hover:text-white"
                      >
                        <ArrowUpRight className="size-4" aria-hidden />
                      </Ext>
                    ) : null}
                  </div>
                  {project.description ? (
                    <p className="mt-2 text-sm leading-6 text-[#52525b]">
                      {project.description}
                    </p>
                  ) : null}
                  {project.tech.length ? (
                    <ul className="mt-4 flex flex-wrap gap-1.5">
                      {project.tech.map((tech) => (
                        <li
                          key={tech}
                          className="rounded-md bg-[#f4f4f5] px-2 py-1 text-xs font-semibold text-[#3f3f46]"
                        >
                          {tech}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {data.skills.length ? (
          <section className="mt-20 text-center">
            <h2 className="text-xs font-bold tracking-[0.2em] text-[var(--site)] uppercase">
              Skills
            </h2>
            <ul className="mx-auto mt-5 flex max-w-3xl flex-wrap justify-center gap-2">
              {data.skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-full border border-[#e4e4e7] bg-white px-4 py-2 text-sm font-semibold"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <footer className="mt-24 rounded-3xl bg-[#18181b] px-6 py-12 text-center text-white">
          <h2 className="text-3xl font-extrabold tracking-tight @2xl:text-4xl">
            Let&apos;s write the next step together.
          </h2>
          {data.email ? (
            <Ext
              href={`mailto:${data.email}`}
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[var(--site)] px-6 text-sm font-bold"
            >
              <Mail className="size-4" aria-hidden />
              {data.email}
            </Ext>
          ) : null}
          <p className="mt-8 text-xs text-white/50">
            © {data.year} {data.name}
          </p>
        </footer>
      </div>
    </div>
  );
}
