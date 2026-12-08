import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { instrumentSerif, interTight } from "./fonts";
import { accentStyle, Ext, type SiteProps, statusLine } from "./shared";

/*
 * Editorial: a quiet, confident page. A giant serif name with the surname
 * in italic accent, numbered sections, hairlines, lots of air.
 */

const serif = "font-[family-name:var(--font-site-instrument)]";
const ink = "text-[#161512]";
const muted = "text-[#161512]/55";

function Section({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="py-14 @2xl:py-20">
      <div className="mb-8 flex items-baseline gap-4 @2xl:mb-12">
        <span className="text-xs text-[var(--site)] tabular-nums">
          {number}
        </span>
        <h2 className={`${serif} text-3xl @2xl:text-4xl`}>{title}</h2>
        <span className="h-px flex-1 translate-y-[-0.35em] bg-[#161512]/12" />
      </div>
      {children}
    </section>
  );
}

export function EditorialSite({ data, accent }: SiteProps) {
  let count = 0;
  const next = () => String(++count).padStart(2, "0");
  const status = statusLine(data);

  return (
    <div
      style={accentStyle(accent)}
      className={`${instrumentSerif.variable} ${interTight.variable} @container bg-[#faf8f3] font-[family-name:var(--font-site-inter-tight)] ${ink} antialiased`}
    >
      <div className="mx-auto max-w-5xl px-6 py-7 @2xl:px-14 @2xl:py-10">
        <header className="flex items-center justify-between gap-4 text-[13px]">
          <span className={`${serif} text-2xl leading-none`}>
            {data.initials}
            <span className="text-[var(--site)]">.</span>
          </span>
          <nav
            className={`flex flex-wrap justify-end gap-x-5 gap-y-1 ${muted}`}
          >
            {data.links.map((link) => (
              <Ext
                key={link.label}
                href={link.href}
                className="transition-colors hover:text-[#161512]"
              >
                {link.label}
              </Ext>
            ))}
            {data.email ? (
              <Ext
                href={`mailto:${data.email}`}
                className="transition-colors hover:text-[#161512]"
              >
                Email
              </Ext>
            ) : null}
          </nav>
        </header>

        <section className="pt-16 pb-10 @2xl:pt-28 @2xl:pb-14">
          {status ? (
            <p className={`mb-8 flex items-center gap-2.5 text-sm ${muted}`}>
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--site)] opacity-50 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-[var(--site)]" />
              </span>
              {status}
            </p>
          ) : null}
          <h1
            className={`${serif} text-[17cqw] leading-[0.86] tracking-[-0.035em] @2xl:text-[12.5cqw]`}
          >
            {data.first}
            {data.last ? (
              <>
                <br />
                <em className="text-[var(--site)]">{data.last}</em>
              </>
            ) : null}
          </h1>
          {data.headline ? (
            <p className="mt-10 max-w-2xl text-xl leading-snug font-light text-[#161512]/85 @2xl:text-[1.65rem]">
              {data.headline}
            </p>
          ) : null}
          {data.summary ? (
            <p className={`mt-6 max-w-xl text-[15px] leading-7 ${muted}`}>
              {data.summary}
            </p>
          ) : null}
        </section>

        {data.projects.length ? (
          <Section number={next()} title="Selected work">
            <ol className="border-t border-[#161512]/12">
              {data.projects.map((project, index) => (
                <li
                  key={project.id}
                  className="group grid gap-3 border-b border-[#161512]/12 py-7 @2xl:grid-cols-[3rem_1fr_auto] @2xl:items-start @2xl:gap-8"
                >
                  <span className="pt-2 text-xs text-[#161512]/40 tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3
                      className={`${serif} text-3xl leading-tight transition-colors group-hover:text-[var(--site)] @2xl:text-[2.6rem]`}
                    >
                      {project.name}
                    </h3>
                    {project.description ? (
                      <p
                        className={`mt-2 max-w-xl text-[15px] leading-6 ${muted}`}
                      >
                        {project.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-4 @2xl:pt-3">
                    {project.tech.length ? (
                      <span className="text-xs text-[#161512]/50">
                        {project.tech.slice(0, 3).join(" · ")}
                      </span>
                    ) : null}
                    {project.href ? (
                      <Ext
                        href={project.href}
                        label={`Open ${project.name}`}
                        className="grid size-10 shrink-0 place-items-center rounded-full border border-[#161512]/15 transition-colors group-hover:border-[var(--site)] group-hover:bg-[var(--site)] group-hover:text-white"
                      >
                        <ArrowUpRight className="size-4" aria-hidden />
                      </Ext>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </Section>
        ) : null}

        {data.experiences.length ? (
          <Section number={next()} title="Experience">
            <ul className="space-y-9">
              {data.experiences.map((item) => (
                <li
                  key={item.id}
                  className="grid gap-1 @2xl:grid-cols-[13rem_1fr] @2xl:gap-8"
                >
                  <p className={`text-sm ${muted} tabular-nums`}>
                    {item.period}
                  </p>
                  <div>
                    <p className="text-lg font-medium">
                      {item.title}
                      <span className={`${serif} text-xl font-normal italic`}>
                        {" "}
                        at {item.company}
                      </span>
                    </p>
                    {item.bullets.length ? (
                      <ul
                        className={`mt-2 space-y-1.5 text-[15px] leading-6 ${muted}`}
                      >
                        {item.bullets.slice(0, 3).map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        {data.educations.length ? (
          <Section number={next()} title="Education">
            <ul className="space-y-6">
              {data.educations.map((item) => (
                <li
                  key={item.id}
                  className="grid gap-1 @2xl:grid-cols-[13rem_1fr] @2xl:gap-8"
                >
                  <p className={`text-sm ${muted} tabular-nums`}>
                    {item.period}
                  </p>
                  <p className="text-lg">
                    {item.degree || item.school}
                    {item.degree ? (
                      <span className={`${serif} text-xl italic ${muted}`}>
                        {" "}
                        · {item.school}
                      </span>
                    ) : null}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        {data.skills.length ? (
          <Section number={next()} title="Toolkit">
            <p
              className={`${serif} max-w-4xl text-3xl leading-snug @2xl:text-[2.6rem]`}
            >
              {data.skills.map((skill, index) => (
                <span key={skill}>
                  {skill}
                  {index < data.skills.length - 1 ? (
                    <span className="text-[var(--site)]"> / </span>
                  ) : null}
                </span>
              ))}
            </p>
          </Section>
        ) : null}

        {data.email ? (
          <section className="border-t border-[#161512]/12 pt-16 pb-10 @2xl:pt-24">
            <p className={`text-sm ${muted}`}>Have a role in mind?</p>
            <Ext
              href={`mailto:${data.email}`}
              className={`${serif} mt-2 inline-block text-[15cqw] leading-none transition-colors hover:text-[var(--site)] @2xl:text-[9cqw]`}
            >
              Let&apos;s talk<span className="text-[var(--site)]">.</span>
            </Ext>
            <p className={`mt-4 text-sm ${muted}`}>{data.email}</p>
          </section>
        ) : null}

        <footer
          className={`flex flex-wrap justify-between gap-3 border-t border-[#161512]/12 pt-6 text-xs ${muted}`}
        >
          <span>
            © {data.year} {data.name}
          </span>
          {data.location ? <span>{data.location}</span> : null}
        </footer>
      </div>
    </div>
  );
}
