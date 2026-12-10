import { ArrowUpRight } from "lucide-react";
import { spaceGrotesk } from "./fonts";
import { accentStyle, Ext, type SiteProps } from "./shared";

/*
 * Studio: bold and brutalist. A running ticker, the name as tall as the
 * page is wide, heavy borders, projects as huge numbered rows that invert
 * on hover, and a full-bleed accent block to finish.
 */

const border = "border-[#0f0f0f]";

export function StudioSite({ data, accent }: SiteProps) {
  const about = data.summary || data.headline;
  const doing =
    [data.role, data.headline].find(
      (text) => text && !about.toLowerCase().includes(text.toLowerCase()),
    ) ?? "";
  const ticker = [
    data.role ? `Open to ${data.role}` : "Portfolio",
    data.headline,
    data.location,
    ...data.skills.slice(0, 6),
  ].filter(Boolean);

  return (
    <div
      style={accentStyle(accent)}
      className={`${spaceGrotesk.variable} @container bg-[#efece4] font-[family-name:var(--font-site-space)] text-[#0f0f0f] antialiased`}
    >
      <style>{`@keyframes site-ticker { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>

      {/* The ticker: the same strip twice, sliding by half. */}
      <div className="overflow-hidden border-b-2 border-[#0f0f0f] bg-[#0f0f0f] py-2.5 text-[#efece4]">
        <div className="flex w-max animate-[site-ticker_28s_linear_infinite] motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              aria-hidden={copy === 1}
              className="flex shrink-0 items-center gap-6 pr-6 text-sm font-medium tracking-wide uppercase"
            >
              {[...ticker, ...ticker].map((item, index) => (
                <span
                  key={`${item}-${index}`}
                  className="flex items-center gap-6"
                >
                  {item}
                  <span className="text-[var(--site)]">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <header className="px-5 pt-6 @2xl:px-10 @2xl:pt-10">
        <div className="flex justify-between text-xs font-medium tracking-wide uppercase">
          <span>Portfolio ©{data.year}</span>
          <span>{data.location || "Worldwide"}</span>
        </div>
        <h1 className="mt-6 text-[16cqw] leading-[0.8] font-bold tracking-[-0.06em] uppercase @2xl:mt-10">
          {data.first}
          {data.last ? (
            <span className="block">
              {data.last}
              <span className="text-[var(--site)]">*</span>
            </span>
          ) : (
            <span className="text-[var(--site)]">*</span>
          )}
        </h1>
      </header>

      <div
        className={`mt-10 grid border-t-2 ${border} ${doing ? "@2xl:grid-cols-3" : "@2xl:grid-cols-2"}`}
      >
        <div className={`border-b-2 ${border} p-5 @2xl:border-r-2 @2xl:p-8`}>
          <p className="text-xs font-bold tracking-widest uppercase">(About)</p>
          <p className="mt-4 text-lg leading-snug font-medium">{about}</p>
        </div>
        {doing ? (
          <div
            className={`border-b-2 ${border} bg-[var(--site)] p-5 text-white @2xl:border-r-2 @2xl:p-8`}
          >
            <p className="text-xs font-bold tracking-widest uppercase opacity-80">
              (Doing)
            </p>
            <p className="mt-4 text-3xl leading-[1.05] font-bold tracking-tight uppercase">
              {doing}
            </p>
          </div>
        ) : null}
        <div className={`border-b-2 ${border} p-5 @2xl:p-8`}>
          <p className="text-xs font-bold tracking-widest uppercase">
            (Find me)
          </p>
          <ul className="mt-4 space-y-2 text-lg font-medium">
            {data.email ? (
              <li>
                <Ext
                  href={`mailto:${data.email}`}
                  className="underline-offset-4 hover:underline"
                >
                  {data.email}
                </Ext>
              </li>
            ) : null}
            {data.links.map((link) => (
              <li key={link.label}>
                <Ext
                  href={link.href}
                  className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
                >
                  {link.label}
                  <ArrowUpRight className="size-4" aria-hidden />
                </Ext>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {data.projects.length ? (
        <section>
          <p className="px-5 pt-10 pb-4 text-xs font-bold tracking-widest uppercase @2xl:px-10">
            (Selected projects — {data.projects.length})
          </p>
          <ul className={`border-t-2 ${border}`}>
            {data.projects.map((project, index) => {
              const row = (
                <>
                  <div className="min-w-0">
                    <p className="text-xs font-bold opacity-60">
                      ({String(index + 1).padStart(2, "0")})
                    </p>
                    <p className="mt-1 text-[8cqw] leading-[0.95] font-bold tracking-tight uppercase @2xl:text-[5.5cqw]">
                      {project.name}
                    </p>
                    {project.description ? (
                      <p className="mt-3 max-w-xl text-base leading-snug opacity-75">
                        {project.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 @2xl:justify-end">
                    {project.tech.slice(0, 3).map((tech) => (
                      <span
                        key={tech}
                        className="border-2 border-current px-2 py-0.5 text-xs font-bold uppercase"
                      >
                        {tech}
                      </span>
                    ))}
                    <ArrowUpRight
                      className="size-10 transition-transform duration-300 group-hover:rotate-45"
                      aria-hidden
                    />
                  </div>
                </>
              );
              const className = `group flex flex-col gap-4 border-b-2 ${border} px-5 py-7 transition-colors hover:bg-[#0f0f0f] hover:text-[#efece4] @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:px-10`;
              return (
                <li key={project.id}>
                  {project.href ? (
                    <Ext href={project.href} className={className}>
                      {row}
                    </Ext>
                  ) : (
                    <div className={className}>{row}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {[
        {
          key: "experience",
          title: "(Experience)",
          items: data.experiences.map((item) => ({
            id: item.id,
            what: item.title,
            where: item.company,
            when: item.period,
          })),
        },
        {
          key: "education",
          title: "(Education)",
          items: data.educations.map((item) => ({
            id: item.id,
            what: item.degree || "Studies",
            where: item.school,
            when: item.period,
          })),
        },
      ]
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <section key={group.key} className="px-5 py-12 @2xl:px-10">
            <p className="mb-5 text-xs font-bold tracking-widest uppercase">
              {group.title}
            </p>
            <ul className={`border-t-2 ${border}`}>
              {group.items.map((item) => (
                <li
                  key={item.id}
                  className={`grid gap-1 border-b-2 ${border} py-4 text-lg font-medium @2xl:grid-cols-[1.2fr_1fr_auto] @2xl:gap-6`}
                >
                  <span className="font-bold uppercase">{item.what}</span>
                  <span>{item.where}</span>
                  <span className="text-sm tabular-nums opacity-60 @2xl:text-base">
                    {item.when}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}

      {data.skills.length ? (
        <section className="px-5 pb-12 @2xl:px-10">
          <p className="mb-5 text-xs font-bold tracking-widest uppercase">
            (Stack)
          </p>
          <ul className="flex flex-wrap gap-2">
            {data.skills.map((skill, index) => (
              <li
                key={skill}
                className={`border-2 ${border} px-3 py-1.5 text-sm font-bold uppercase ${
                  index < 3 ? "bg-[#0f0f0f] text-[#efece4]" : ""
                }`}
              >
                {skill}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <footer className="bg-[var(--site)] px-5 py-10 text-white @2xl:px-10 @2xl:py-16">
        <p className="text-xs font-bold tracking-widest uppercase opacity-80">
          (Next)
        </p>
        <p className="mt-4 text-[12cqw] leading-[0.85] font-bold tracking-[-0.05em] uppercase @2xl:text-[8cqw]">
          Let&apos;s work together
        </p>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4 text-sm font-medium">
          {data.email ? (
            <Ext
              href={`mailto:${data.email}`}
              className="inline-flex items-center gap-2 border-2 border-white px-4 py-2 text-base font-bold uppercase transition-colors hover:bg-white hover:text-[#0f0f0f]"
            >
              {data.email}
              <ArrowUpRight className="size-5" aria-hidden />
            </Ext>
          ) : (
            <span />
          )}
          <span>
            © {data.year} {data.name}
          </span>
        </div>
      </footer>
    </div>
  );
}
