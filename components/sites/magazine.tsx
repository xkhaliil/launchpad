import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { fraunces, interTight } from "./fonts";
import { accentStyle, Ext, type SiteProps } from "./shared";

/*
 * Magazine: a newspaper feature about the student. A masthead, the name
 * set in heavy display serif, a drop cap, projects as articles with
 * kickers and decks, and a sidebar "at a glance".
 */

const serif = "font-[family-name:var(--font-site-fraunces)]";
const sans = "font-[family-name:var(--font-site-inter-tight)]";
const kicker = `${sans} text-[11px] font-semibold tracking-[0.18em] uppercase`;

function SideBlock({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-[#1c1915] pt-3">
      <h3 className={`${kicker} text-[var(--site)]`}>{title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function MagazineSite({ data, accent }: SiteProps) {
  return (
    <div
      style={accentStyle(accent)}
      className={`${fraunces.variable} ${interTight.variable} @container bg-[#f4efe4] ${serif} text-[#1c1915] antialiased`}
    >
      <div className="mx-auto max-w-6xl px-5 py-6 @2xl:px-12 @2xl:py-10">
        {/* Masthead. */}
        <div
          className={`${sans} flex items-center justify-between border-y border-[#1c1915] py-2 text-[11px] font-medium tracking-[0.16em] uppercase`}
        >
          <span>Vol. {data.year % 100} — Portfolio</span>
          <span className="hidden @xl:inline">
            {data.location || "Worldwide"}
          </span>
          <span>Edition {data.year}</span>
        </div>
        <h1 className="mt-6 text-center text-[15cqw] leading-[0.88] font-black tracking-[-0.03em] [font-variation-settings:'opsz'_144] @2xl:text-[11cqw]">
          {data.name}
        </h1>
        {data.headline ? (
          <p className="mx-auto mt-4 max-w-2xl text-center text-xl leading-snug italic @2xl:text-2xl">
            {data.headline}
          </p>
        ) : null}
        <div className="mt-6 border-t-4 border-double border-[#1c1915]" />

        <div className="mt-10 grid gap-12 @4xl:grid-cols-[1fr_17rem]">
          <main className="min-w-0">
            {data.summary ? (
              <article>
                <p className={`${kicker} text-[var(--site)]`}>The feature</p>
                <p className="mt-4 text-[17px] leading-8 first-letter:float-left first-letter:mt-1 first-letter:mr-3 first-letter:text-[4.6rem] first-letter:leading-[0.8] first-letter:font-black first-letter:text-[var(--site)] @3xl:columns-2 @3xl:gap-10">
                  {data.summary}
                </p>
              </article>
            ) : null}

            {data.projects.length ? (
              <section className="mt-12">
                <div className="flex items-baseline gap-4 border-b border-[#1c1915] pb-2">
                  <h2 className="text-3xl font-bold tracking-tight">
                    Selected projects
                  </h2>
                  <span className={`${sans} text-xs opacity-60`}>
                    {data.projects.length} stories
                  </span>
                </div>
                <div className="grid @2xl:grid-cols-2">
                  {data.projects.map((project, index) => (
                    <article
                      key={project.id}
                      className={`border-b border-[#1c1915]/25 py-7 @2xl:px-6 ${
                        index % 2 === 0
                          ? "@2xl:border-r @2xl:pl-0"
                          : "@2xl:pr-0"
                      }`}
                    >
                      {project.tech.length ? (
                        <p className={`${kicker} text-[var(--site)]`}>
                          {project.tech.slice(0, 3).join(" · ")}
                        </p>
                      ) : null}
                      <h3 className="mt-2 text-[1.9rem] leading-[1.05] font-bold tracking-tight">
                        {project.name}
                      </h3>
                      {project.description ? (
                        <p className="mt-3 text-lg leading-snug italic opacity-75">
                          {project.description}
                        </p>
                      ) : null}
                      {project.bullets.length ? (
                        <p className="mt-3 text-[15px] leading-7">
                          {project.bullets.slice(0, 2).join(" ")}
                        </p>
                      ) : null}
                      {project.href ? (
                        <Ext
                          href={project.href}
                          className={`${sans} mt-4 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-[var(--site)] decoration-2 underline-offset-4`}
                        >
                          Read more
                          <ArrowRight className="size-4" aria-hidden />
                        </Ext>
                      ) : null}
                    </article>
                  ))}
                </div>
              </section>
            ) : null}
          </main>

          <aside className="space-y-8 @4xl:border-l @4xl:border-[#1c1915]/25 @4xl:pl-8">
            <SideBlock title="At a glance">
              <dl className="space-y-2 text-[15px]">
                {data.role ? (
                  <div>
                    <dt className={`${sans} text-xs opacity-60`}>
                      Looking for
                    </dt>
                    <dd className="italic">{data.role} roles</dd>
                  </div>
                ) : null}
                {data.location ? (
                  <div>
                    <dt className={`${sans} text-xs opacity-60`}>Based in</dt>
                    <dd className="italic">{data.location}</dd>
                  </div>
                ) : null}
                {data.email ? (
                  <div>
                    <dt className={`${sans} text-xs opacity-60`}>Write to</dt>
                    <dd>
                      <Ext
                        href={`mailto:${data.email}`}
                        className="break-all underline decoration-[var(--site)] underline-offset-4"
                      >
                        {data.email}
                      </Ext>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </SideBlock>

            {data.experiences.length ? (
              <SideBlock title="Career">
                <ul className="space-y-4">
                  {data.experiences.map((item) => (
                    <li key={item.id}>
                      <p className="leading-tight font-semibold">
                        {item.title}
                      </p>
                      <p className="italic">{item.company}</p>
                      <p className={`${sans} mt-0.5 text-xs opacity-60`}>
                        {item.period}
                      </p>
                    </li>
                  ))}
                </ul>
              </SideBlock>
            ) : null}

            {data.educations.length ? (
              <SideBlock title="Education">
                <ul className="space-y-3">
                  {data.educations.map((item) => (
                    <li key={item.id}>
                      <p className="leading-tight font-semibold">
                        {item.school}
                      </p>
                      {item.degree ? (
                        <p className="italic">{item.degree}</p>
                      ) : null}
                      <p className={`${sans} mt-0.5 text-xs opacity-60`}>
                        {item.period}
                      </p>
                    </li>
                  ))}
                </ul>
              </SideBlock>
            ) : null}

            {data.skills.length ? (
              <SideBlock title="Toolbox">
                <p className="text-[15px] leading-7">
                  {data.skills.join(", ")}.
                </p>
              </SideBlock>
            ) : null}

            {data.languages.length ? (
              <SideBlock title="Languages">
                <p className="text-[15px] leading-7">
                  {data.languages
                    .map((item) => `${item.name} (${item.level})`)
                    .join(", ")}
                </p>
              </SideBlock>
            ) : null}
          </aside>
        </div>

        <footer
          className={`${sans} mt-14 flex flex-wrap justify-between gap-3 border-t-4 border-double border-[#1c1915] pt-4 text-xs tracking-wide uppercase`}
        >
          <span>
            © {data.year} {data.name}
          </span>
          <span className="flex gap-4">
            {data.links.map((link) => (
              <Ext
                key={link.label}
                href={link.href}
                className="hover:text-[var(--site)]"
              >
                {link.label}
              </Ext>
            ))}
          </span>
        </footer>
      </div>
    </div>
  );
}
