import { Globe, Mail, MapPin, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { plexSans, plexSerif } from "./fonts";
import { accentStyle, Ext, LinkIcon, type SiteProps } from "./shared";

/*
 * Résumé: a clean paper CV on a desk-grey page, the kind recruiters
 * print. Serif name, a fine accent rule, two columns: experience and
 * projects; skills, education and languages beside them.
 */

const serif = "font-[family-name:var(--font-site-plex-serif)]";

function Heading({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-4 border-b border-[#1f1f1f]/15 pb-1.5 text-[11px] font-semibold tracking-[0.2em] text-[var(--site)] uppercase">
      {children}
    </h2>
  );
}

export function ResumeSite({ data, accent }: SiteProps) {
  const contacts: { icon: ReactNode; text: string; href?: string }[] = [];
  if (data.email) {
    contacts.push({
      icon: <Mail className="size-3.5" aria-hidden />,
      text: data.email,
      href: `mailto:${data.email}`,
    });
  }
  if (data.phone) {
    contacts.push({
      icon: <Phone className="size-3.5" aria-hidden />,
      text: data.phone,
    });
  }
  if (data.location) {
    contacts.push({
      icon: <MapPin className="size-3.5" aria-hidden />,
      text: data.location,
    });
  }
  for (const link of data.links) {
    contacts.push({
      icon:
        link.label === "Website" ? (
          <Globe className="size-3.5" aria-hidden />
        ) : (
          <LinkIcon link={link} className="size-3.5" />
        ),
      text: link.display,
      href: link.href,
    });
  }

  return (
    <div
      style={accentStyle(accent)}
      className={`${plexSans.variable} ${plexSerif.variable} @container bg-[#e6e3de] px-3 py-6 font-[family-name:var(--font-site-plex-sans)] text-[#1f1f1f] antialiased @2xl:px-10 @2xl:py-14`}
    >
      <div className="mx-auto mb-3 flex max-w-[52rem] items-center justify-between text-xs text-[#1f1f1f]/50">
        <span>Résumé</span>
        <span>{data.name}</span>
      </div>

      <article className="mx-auto max-w-[52rem] bg-white px-6 py-8 text-[13.5px] leading-relaxed shadow-[0_1px_2px_rgba(0,0,0,0.06),0_30px_60px_-24px_rgba(0,0,0,0.3)] @2xl:px-14 @2xl:py-14">
        <header className="flex flex-col gap-5 border-b-2 border-[var(--site)] pb-6 @2xl:flex-row @2xl:items-end @2xl:justify-between">
          <div>
            <h1
              className={`${serif} text-4xl leading-tight font-semibold tracking-tight @2xl:text-[2.75rem]`}
            >
              {data.name}
            </h1>
            {data.headline ? (
              <p className="mt-1.5 text-xs font-semibold tracking-[0.18em] text-[var(--site)] uppercase">
                {data.headline}
              </p>
            ) : null}
          </div>
          {contacts.length ? (
            <ul className="space-y-1 text-[12.5px] text-[#1f1f1f]/75 @2xl:text-right">
              {contacts.map((item) => (
                <li
                  key={item.text}
                  className="flex items-center gap-2 @2xl:justify-end"
                >
                  <span className="text-[var(--site)] @2xl:order-2">
                    {item.icon}
                  </span>
                  {item.href ? (
                    <Ext href={item.href} className="hover:underline">
                      {item.text}
                    </Ext>
                  ) : (
                    <span>{item.text}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </header>

        {data.summary ? (
          <p className="mt-6 text-[14px] leading-7 text-[#1f1f1f]/85">
            {data.summary}
          </p>
        ) : null}

        <div className="mt-8 grid gap-10 @2xl:grid-cols-[1fr_14rem]">
          <div className="space-y-9">
            {data.experiences.length ? (
              <section>
                <Heading>Experience</Heading>
                <ul className="space-y-6">
                  {data.experiences.map((item) => (
                    <li key={item.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <p className="font-semibold">
                          {item.title}
                          <span className="font-normal text-[#1f1f1f]/70">
                            {" "}
                            · {item.company}
                          </span>
                        </p>
                        <p className="text-xs text-[#1f1f1f]/55 tabular-nums">
                          {item.period}
                        </p>
                      </div>
                      {item.location ? (
                        <p className="text-xs text-[#1f1f1f]/50">
                          {item.location}
                        </p>
                      ) : null}
                      {item.bullets.length ? (
                        <ul className="mt-2 list-disc space-y-1 pl-4 marker:text-[var(--site)]">
                          {item.bullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {data.projects.length ? (
              <section>
                <Heading>Projects</Heading>
                <ul className="space-y-5">
                  {data.projects.map((project) => (
                    <li key={project.id}>
                      <p className="font-semibold">
                        {project.href ? (
                          <Ext href={project.href} className="hover:underline">
                            {project.name}
                          </Ext>
                        ) : (
                          project.name
                        )}
                        {project.description ? (
                          <span className="font-normal text-[#1f1f1f]/75">
                            {" "}
                            — {project.description}
                          </span>
                        ) : null}
                      </p>
                      {project.bullets.length ? (
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 marker:text-[var(--site)]">
                          {project.bullets.slice(0, 3).map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      ) : null}
                      {project.tech.length ? (
                        <p className="mt-1 text-xs text-[#1f1f1f]/55 italic">
                          {project.tech.join(", ")}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <div className="space-y-9">
            {data.skillGroups.length ? (
              <section>
                <Heading>Skills</Heading>
                <dl className="space-y-3">
                  {data.skillGroups.map((group) => (
                    <div key={group.label}>
                      <dt className="text-xs font-semibold">{group.label}</dt>
                      <dd className="text-[#1f1f1f]/75">
                        {group.items.join(", ")}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            {data.educations.length ? (
              <section>
                <Heading>Education</Heading>
                <ul className="space-y-4">
                  {data.educations.map((item) => (
                    <li key={item.id}>
                      <p className="leading-snug font-semibold">
                        {item.degree || item.school}
                      </p>
                      {item.degree ? (
                        <p className="text-[#1f1f1f]/75">{item.school}</p>
                      ) : null}
                      <p className="text-xs text-[#1f1f1f]/55">
                        {item.period}
                        {item.grade ? ` · ${item.grade}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {data.languages.length ? (
              <section>
                <Heading>Languages</Heading>
                <ul className="space-y-1">
                  {data.languages.map((item) => (
                    <li key={item.name} className="flex justify-between gap-3">
                      <span>{item.name}</span>
                      <span className="text-[#1f1f1f]/55">{item.level}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {data.certifications.length ? (
              <section>
                <Heading>Certifications</Heading>
                <ul className="space-y-2">
                  {data.certifications.map((item) => (
                    <li key={item.name}>
                      <p className="leading-snug font-semibold">{item.name}</p>
                      <p className="text-xs text-[#1f1f1f]/55">
                        {[item.issuer, item.date].filter(Boolean).join(" · ")}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </div>
      </article>

      <p className="mx-auto mt-4 max-w-[52rem] text-center text-xs text-[#1f1f1f]/45">
        © {data.year} {data.name}
      </p>
    </div>
  );
}
