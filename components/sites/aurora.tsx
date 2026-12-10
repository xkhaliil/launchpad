import { ArrowUpRight, Mail } from "lucide-react";
import { accentOnDark } from "@/lib/sites/data";
import { sora } from "./fonts";
import { accentStyle, Ext, LinkIcon, type SiteProps } from "./shared";

/*
 * Aurora: dark, glowing, startup polish. Soft light in the accent behind
 * a faint grid, the name in fading gradient type, glass cards with a line
 * of light along their top.
 */

const glass =
  "rounded-3xl border border-white/10 bg-white/[0.035] backdrop-blur-xl";

export function AuroraSite({ data, accent }: SiteProps) {
  const counts = [
    { value: data.projects.length, label: "Projects shipped" },
    { value: data.experiences.length, label: "Roles held" },
    { value: data.skills.length, label: "Tools in the kit" },
  ].filter((item) => item.value > 0);

  return (
    <div
      style={accentStyle(accentOnDark(accent))}
      className={`${sora.variable} @container relative isolate overflow-hidden bg-[#06060a] font-[family-name:var(--font-site-sora)] text-white antialiased`}
    >
      {/* Light and grid behind everything. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-56 left-1/2 size-[44rem] -translate-x-1/2 rounded-full bg-[var(--site)] opacity-35 blur-[130px]" />
        <div className="absolute top-40 -right-40 size-[30rem] rounded-full bg-[#7c3aed] opacity-20 blur-[120px]" />
        <div className="absolute top-[28rem] -left-40 size-[26rem] rounded-full bg-[#0891b2] opacity-15 blur-[120px]" />
        <div className="absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)] [background-size:56px_56px]" />
      </div>

      <div className="mx-auto max-w-5xl px-5 pb-12 @2xl:px-10">
        <nav
          className={`mx-auto mt-5 flex max-w-xl items-center justify-between gap-3 rounded-full px-2 py-2 pl-5 text-sm ${glass}`}
        >
          <span className="font-semibold tracking-tight">{data.initials}</span>
          <span className="flex items-center gap-1">
            {data.links.map((link) => (
              <Ext
                key={link.label}
                href={link.href}
                label={link.label}
                className="grid size-9 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                <LinkIcon link={link} />
              </Ext>
            ))}
            {data.email ? (
              <Ext
                href={`mailto:${data.email}`}
                className="ml-1 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#06060a]"
              >
                Contact
              </Ext>
            ) : null}
          </span>
        </nav>

        <header className="pt-20 pb-16 text-center @2xl:pt-28">
          {data.role ? (
            <p
              className={`mx-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-white/80 ${glass}`}
            >
              <span className="size-1.5 rounded-full bg-[var(--site)] shadow-[0_0_12px_var(--site)]" />
              Open to {data.role.toLowerCase()} roles
              {data.location ? ` · ${data.location}` : ""}
            </p>
          ) : null}
          <h1 className="mx-auto mt-7 max-w-4xl bg-gradient-to-b from-white via-white to-white/35 bg-clip-text text-[13cqw] leading-[0.95] font-semibold tracking-[-0.045em] text-transparent @2xl:text-[8.5cqw]">
            {data.name}
          </h1>
          {data.headline ? (
            <p className="mx-auto mt-6 max-w-xl text-lg text-white/60">
              {data.headline}
            </p>
          ) : null}
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            {data.email ? (
              <Ext
                href={`mailto:${data.email}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#06060a] shadow-[0_0_40px_-8px_var(--site)]"
              >
                <Mail className="size-4" aria-hidden />
                Start a conversation
              </Ext>
            ) : null}
            {data.projects[0]?.href ? (
              <Ext
                href={data.projects[0].href}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-6 text-sm font-semibold text-white/85 transition-colors hover:bg-white/10"
              >
                See my work
                <ArrowUpRight className="size-4" aria-hidden />
              </Ext>
            ) : null}
          </div>
        </header>

        {counts.length ? (
          <dl
            className={`grid divide-white/10 @lg:grid-cols-3 @lg:divide-x ${glass}`}
          >
            {counts.map((item) => (
              <div key={item.label} className="px-6 py-6 text-center">
                <dd className="text-4xl font-semibold tracking-tight">
                  {item.value}
                </dd>
                <dt className="mt-1 text-xs text-white/50">{item.label}</dt>
              </div>
            ))}
          </dl>
        ) : null}

        {data.summary ? (
          <p className="mx-auto mt-20 max-w-3xl text-center text-2xl leading-snug text-white/80 @2xl:text-[1.75rem]">
            {data.summary}
          </p>
        ) : null}

        {data.projects.length ? (
          <section className="mt-24">
            <h2 className="text-sm font-medium text-[var(--site)]">
              Selected work
            </h2>
            <ul className="mt-5 grid gap-4 @2xl:grid-cols-2">
              {data.projects.map((project) => (
                <li
                  key={project.id}
                  className={`group relative overflow-hidden p-7 transition-colors hover:border-white/25 ${glass}`}
                >
                  <span className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--site)] to-transparent opacity-70" />
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-xl font-semibold tracking-tight">
                      {project.name}
                    </h3>
                    {project.href ? (
                      <Ext
                        href={project.href}
                        label={`Open ${project.name}`}
                        className="text-white/40 transition-colors group-hover:text-white"
                      >
                        <ArrowUpRight className="size-5" aria-hidden />
                      </Ext>
                    ) : null}
                  </div>
                  {project.description ? (
                    <p className="mt-3 text-[15px] leading-7 text-white/60">
                      {project.description}
                    </p>
                  ) : null}
                  {project.tech.length ? (
                    <ul className="mt-6 flex flex-wrap gap-2">
                      {project.tech.map((tech) => (
                        <li
                          key={tech}
                          className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70"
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
            <section
              key={group.key}
              className="mt-24 grid gap-10 @3xl:grid-cols-[14rem_1fr]"
            >
              <h2 className="text-sm font-medium text-[var(--site)]">
                {group.title}
              </h2>
              <ul className="space-y-8">
                {group.items.map((item) => (
                  <li key={item.id} className="relative pl-7">
                    <span className="absolute top-2 left-0 size-2 rounded-full bg-[var(--site)] shadow-[0_0_14px_var(--site)]" />
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <p className="text-lg font-semibold">
                        {item.title}
                        <span className="text-white/50"> · {item.place}</span>
                      </p>
                      <p className="text-xs text-white/40 tabular-nums">
                        {item.period}
                      </p>
                    </div>
                    {item.bullets.length ? (
                      <ul className="mt-2 space-y-1 text-[15px] leading-6 text-white/55">
                        {item.bullets.slice(0, 2).map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}

        {data.skills.length ? (
          <section className="mt-24 grid gap-10 @3xl:grid-cols-[14rem_1fr]">
            <h2 className="text-sm font-medium text-[var(--site)]">Toolkit</h2>
            <ul className="flex flex-wrap gap-2">
              {data.skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-white/80"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <footer className="mt-28 text-center">
          <p className="bg-gradient-to-b from-white to-white/30 bg-clip-text text-[10cqw] leading-none font-semibold tracking-[-0.04em] text-transparent @2xl:text-[6.5cqw]">
            Let&apos;s build something.
          </p>
          {data.email ? (
            <Ext
              href={`mailto:${data.email}`}
              className="mt-6 inline-block text-lg text-[var(--site)] underline-offset-8 hover:underline"
            >
              {data.email}
            </Ext>
          ) : null}
          <p className="mt-16 text-xs text-white/35">
            © {data.year} {data.name}
          </p>
        </footer>
      </div>
    </div>
  );
}
