import type { ReactNode } from "react";
import { accentOnDark, shortHash } from "@/lib/sites/data";
import { jetbrainsMono } from "./fonts";
import { accentStyle, Ext, type SiteProps } from "./shared";

/*
 * Terminal: the profile as a terminal session. `whoami`, `ls projects/`,
 * the career as a `git log`, skills as syntax-coloured JSON, a blinking
 * cursor at the end. Colours follow a dark editor theme.
 */

const C = {
  comment: "text-[#7d8590]",
  string: "text-[#a5d6ff]",
  key: "text-[#7ee787]",
  hash: "text-[#e3b341]",
  dir: "text-[#79c0ff]",
  branch: "text-[#56d4dd]",
  punct: "text-[#8b949e]",
};
const TAG_COLOURS = ["text-[#ffa657]", "text-[#d2a8ff]", "text-[#7ee787]"];

function Prompt({ handle, command }: { handle: string; command: string }) {
  return (
    <p className="flex flex-wrap gap-x-2">
      <span className="font-bold text-[var(--site)]">➜</span>
      <span className={C.dir}>~/{handle}</span>
      <span className="text-white">{command}</span>
    </p>
  );
}

function Block({
  handle,
  command,
  children,
}: {
  handle: string;
  command: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <Prompt handle={handle} command={command} />
      <div className="pl-0 @2xl:pl-5">{children}</div>
    </section>
  );
}

export function TerminalSite({ data, accent }: SiteProps) {
  const handle =
    data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "me";
  const json = Object.fromEntries(
    data.skillGroups.map((group) => [group.label.toLowerCase(), group.items]),
  );

  return (
    <div
      style={accentStyle(accentOnDark(accent))}
      className={`${jetbrainsMono.variable} @container bg-[#010409] p-3 font-[family-name:var(--font-site-jetbrains)] text-[13px] leading-relaxed text-[#c9d1d9] antialiased @2xl:p-10 @2xl:text-sm`}
    >
      <div className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-white/10 bg-[#0d1117] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]">
        <div className="relative flex items-center gap-2 border-b border-white/10 bg-white/[0.03] px-4 py-3">
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
          <span className="absolute inset-x-0 text-center text-xs text-white/40">
            {handle}@portfolio: ~
          </span>
        </div>

        <div className="space-y-9 p-5 @2xl:p-9">
          <Block handle={handle} command="whoami">
            <h1 className="text-3xl font-extrabold tracking-tight text-white @2xl:text-5xl">
              {data.name}
              <span className="text-[var(--site)]">_</span>
            </h1>
            {data.headline ? (
              <p className={`mt-2 ${C.comment}`}># {data.headline}</p>
            ) : null}
            {data.location || data.role ? (
              <p className={C.comment}>
                #{" "}
                {[
                  data.location,
                  data.role && `open to ${data.role.toLowerCase()} roles`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </Block>

          {data.summary ? (
            <Block handle={handle} command="cat about.md">
              <p className="font-bold text-[var(--site)]"># About</p>
              <p className="mt-2 max-w-3xl text-[#c9d1d9]">{data.summary}</p>
            </Block>
          ) : null}

          {data.projects.length ? (
            <Block handle={handle} command="ls -la projects/">
              <p className={C.comment}>total {data.projects.length}</p>
              <ul className="mt-1 space-y-4">
                {data.projects.map((project) => (
                  <li
                    key={project.id}
                    className="grid gap-x-4 @2xl:grid-cols-[auto_1fr]"
                  >
                    <span className={`hidden ${C.punct} @2xl:inline`}>
                      drwxr-xr-x
                    </span>
                    <div>
                      {project.href ? (
                        <Ext
                          href={project.href}
                          className={`font-bold ${C.dir} underline-offset-4 hover:underline`}
                        >
                          {project.name}/
                        </Ext>
                      ) : (
                        <span className={`font-bold ${C.dir}`}>
                          {project.name}/
                        </span>
                      )}
                      {project.tech.length ? (
                        <span className="ml-3 inline-flex flex-wrap gap-x-2">
                          {project.tech.slice(0, 4).map((tech, index) => (
                            <span
                              key={tech}
                              className={
                                TAG_COLOURS[index % TAG_COLOURS.length]
                              }
                            >
                              [{tech.toLowerCase()}]
                            </span>
                          ))}
                        </span>
                      ) : null}
                      {project.description ? (
                        <p className={`mt-0.5 ${C.comment}`}>
                          └─ {project.description}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}

          {data.experiences.length ? (
            <Block handle={handle} command="git log --oneline --graph career">
              <ul className="space-y-2">
                {data.experiences.map((item, index) => (
                  <li key={item.id} className="flex flex-wrap gap-x-2">
                    <span className="text-[var(--site)]">*</span>
                    <span className={C.hash}>
                      {shortHash(item.id + item.company)}
                    </span>
                    {index === 0 && item.current ? (
                      <span className={C.branch}>(HEAD -&gt; main)</span>
                    ) : null}
                    <span className="text-white">
                      {item.title} @ {item.company}
                    </span>
                    <span className={C.comment}>· {item.period}</span>
                  </li>
                ))}
                {data.educations.map((item) => (
                  <li key={item.id} className="flex flex-wrap gap-x-2">
                    <span className="text-[var(--site)]">*</span>
                    <span className={C.hash}>
                      {shortHash(item.id + item.school)}
                    </span>
                    <span className={C.branch}>(tag: education)</span>
                    <span className="text-white">
                      {item.degree || "Studies"} @ {item.school}
                    </span>
                    <span className={C.comment}>· {item.period}</span>
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}

          {data.skillGroups.length ? (
            <Block handle={handle} command="cat skills.json">
              <pre className="overflow-x-auto whitespace-pre-wrap">
                <span className={C.punct}>{"{"}</span>
                {"\n"}
                {Object.entries(json).map(([key, items], index, all) => (
                  <span key={key}>
                    {"  "}
                    <span className={C.key}>&quot;{key}&quot;</span>
                    <span className={C.punct}>: [</span>
                    {items.map((item, i) => (
                      <span key={item}>
                        <span className={C.string}>&quot;{item}&quot;</span>
                        {i < items.length - 1 ? (
                          <span className={C.punct}>, </span>
                        ) : null}
                      </span>
                    ))}
                    <span className={C.punct}>
                      ]{index < all.length - 1 ? "," : ""}
                    </span>
                    {"\n"}
                  </span>
                ))}
                <span className={C.punct}>{"}"}</span>
              </pre>
            </Block>
          ) : null}

          {data.email || data.links.length ? (
            <Block handle={handle} command="./contact.sh">
              <ul className="space-y-1">
                {data.email ? (
                  <li>
                    <span className={C.key}>email</span>
                    <span className={C.punct}> → </span>
                    <Ext
                      href={`mailto:${data.email}`}
                      className="text-[var(--site)] underline underline-offset-4"
                    >
                      {data.email}
                    </Ext>
                  </li>
                ) : null}
                {data.links.map((link) => (
                  <li key={link.label}>
                    <span className={C.key}>{link.label.toLowerCase()}</span>
                    <span className={C.punct}> → </span>
                    <Ext
                      href={link.href}
                      className={`${C.string} hover:underline`}
                    >
                      {link.display}
                    </Ext>
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}

          <p className="flex items-center gap-2">
            <span className="font-bold text-[var(--site)]">➜</span>
            <span className={C.dir}>~/{handle}</span>
            <span className="inline-block h-[1.15em] w-[0.6em] animate-pulse bg-[var(--site)] motion-reduce:animate-none" />
          </p>
        </div>
      </div>
      <p className={`mx-auto mt-4 max-w-5xl text-center text-xs ${C.comment}`}>
        © {data.year} {data.name}
      </p>
    </div>
  );
}
