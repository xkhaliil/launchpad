"use client";

import { ArrowRight, Check, Pencil, Plus, X } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import type { AtsReport, CvCheck } from "@/lib/core/ats";
import type { SkillCategory } from "@/lib/core/types";
import { type AtsTarget, setAtsTarget } from "@/lib/state/cv-prefs";
import { notify } from "@/lib/state/notices";
import { updateProfile, useAppState } from "@/lib/state/store";
import { useReview } from "../review";
import { Badge, btn, Disclosure, inputClass, listClass } from "../ui";

/*
 * The ATS check beside the CV (lib/core/ats.ts): the score, what it is made
 * of, what to fix first, how the CV matches a job ad, and what a parser
 * reads from it.
 */

export const VERDICT: Record<
  AtsReport["verdict"],
  { title: string; short: string; line: string; tone: string }
> = {
  excellent: {
    title: "Ready for most ATS",
    short: "ready to send",
    line: "Software reads it cleanly and recruiters see results.",
    tone: "var(--color-success)",
  },
  good: {
    title: "Good, a few fixes away",
    short: "good",
    line: "Fix the issues below to reach 85 and up.",
    tone: "var(--color-success)",
  },
  fair: {
    title: "Fair: fix the top issues first",
    short: "fair",
    line: "Some checks fail that recruiters and parsers notice.",
    tone: "var(--color-accent)",
  },
  weak: {
    title: "Needs work before you send it",
    short: "needs work",
    line: "Start with the issues marked serious.",
    tone: "var(--color-danger)",
  },
};

const SEVERITY_DOT: Record<CvCheck["severity"], string> = {
  high: "bg-danger",
  medium: "bg-accent",
  low: "bg-ink/25",
};

const IMPACT: Record<CvCheck["severity"], number> = {
  high: 20,
  medium: 12,
  low: 6,
};

/** Checks a review suggestion can fix (lib/core/rewrite.ts). */
const IN_REVIEW = new Set(["verbs", "results"]);

const LANGUAGES = new Set([
  "Go",
  "Python",
  "TypeScript",
  "JavaScript",
  "Java",
  "C++",
  "C#",
  "Rust",
  "PHP",
  "Kotlin",
  "Swift",
  "Scala",
  "Elixir",
  "SQL",
  "HTML",
  "CSS",
  "Bash",
]);
const FRAMEWORKS = new Set([
  "React",
  "Next.js",
  "Node.js",
  "Vue",
  "Angular",
  "Svelte",
  "Express",
  "Django",
  "Flask",
  "FastAPI",
  "Spring Boot",
  ".NET",
  "Ruby on Rails",
  "Laravel",
  "Tailwind CSS",
  "Pandas",
  "NumPy",
  "TensorFlow",
  "PyTorch",
  "scikit-learn",
  "Jest",
  "Cypress",
  "Playwright",
  "Selenium",
]);
const CLOUD = new Set([
  "AWS",
  "Azure",
  "GCP",
  "Vercel",
  "Firebase",
  "Supabase",
]);

function kindOf(skill: string): SkillCategory {
  if (LANGUAGES.has(skill)) return "language";
  if (FRAMEWORKS.has(skill)) return "framework";
  if (CLOUD.has(skill)) return "cloud";
  return "tool";
}

function ScoreRing({ score, tone }: { score: number; tone: string }) {
  const radius = 30;
  const length = 2 * Math.PI * radius;
  return (
    <div className="relative size-20 shrink-0">
      <svg viewBox="0 0 72 72" className="size-full -rotate-90" aria-hidden>
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          strokeWidth="7"
          className="stroke-ink/8"
        />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          stroke={tone}
          strokeDasharray={length}
          strokeDashoffset={length * (1 - score / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-2xl font-medium tabular-nums">
        {score}
      </span>
    </div>
  );
}

function Target({ target }: { target: AtsTarget }) {
  const { jobAds } = useAppState();
  const id = useId();
  const value =
    target.kind === "job"
      ? `job:${target.id}`
      : target.kind === "paste"
        ? "paste"
        : "general";
  return (
    <div className="space-y-2">
      <label htmlFor={`${id}-target`} className="text-sm font-medium">
        Check against
      </label>
      <select
        id={`${id}-target`}
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          if (next === "general") setAtsTarget({ kind: "general" });
          else if (next === "paste")
            setAtsTarget({
              kind: "paste",
              title: target.kind === "paste" ? target.title : "",
              text: target.kind === "paste" ? target.text : "",
            });
          else setAtsTarget({ kind: "job", id: next.slice(4) });
        }}
        className={`${inputClass} h-10 text-sm`}
      >
        <option value="general">Any job (general check)</option>
        {jobAds.length > 0 ? (
          <optgroup label="Your applications">
            {jobAds.map((job) => (
              <option key={job.id} value={`job:${job.id}`}>
                {[job.title, job.company].filter(Boolean).join(" · ") ||
                  "Untitled ad"}
              </option>
            ))}
          </optgroup>
        ) : null}
        <option value="paste">Paste a job ad…</option>
      </select>
      {target.kind === "paste" ? (
        <>
          <label htmlFor={`${id}-title`} className="sr-only">
            Job title
          </label>
          <input
            id={`${id}-title`}
            value={target.title}
            onChange={(event) =>
              setAtsTarget({ ...target, title: event.target.value })
            }
            placeholder="Job title, e.g. Junior Backend Engineer"
            className={`${inputClass} h-10 text-sm`}
          />
          <label htmlFor={`${id}-text`} className="sr-only">
            Job ad text
          </label>
          <textarea
            id={`${id}-text`}
            rows={5}
            value={target.text}
            onChange={(event) =>
              setAtsTarget({ ...target, text: event.target.value })
            }
            placeholder="Paste the whole job ad: tasks, requirements, nice to haves."
            className={`${inputClass} py-2.5 text-sm leading-6`}
          />
        </>
      ) : null}
    </div>
  );
}

export function AtsPanel({
  report,
  target,
}: {
  report: AtsReport;
  target: AtsTarget;
}) {
  const review = useReview();
  const { profile } = useAppState();
  const verdict = VERDICT[report.verdict];
  const failed = report.checks
    .filter((check) => !check.passed)
    .sort(
      (a, b) =>
        IMPACT[b.severity] * (1 - b.ratio) - IMPACT[a.severity] * (1 - a.ratio),
    );
  const passed = report.checks.filter((check) => check.passed);
  const bulletFixes = review.countFor("cv");
  const waitingForAd = target.kind === "paste" && !target.text.trim();

  const addSkill = (name: string) => {
    if (
      profile.skills.some(
        (skill) => skill.name.toLowerCase() === name.toLowerCase(),
      )
    )
      return;
    updateProfile((current) => ({
      ...current,
      skills: [...current.skills, { name, category: kindOf(name) }],
    }));
    notify(`Added ${name} to your skills.`, "success");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <ScoreRing score={report.score} tone={verdict.tone} />
        <div className="min-w-0">
          <h2 className="text-lg leading-snug font-medium tracking-tight">
            {verdict.title}
          </h2>
          <p className="mt-0.5 text-sm text-ink-muted">{verdict.line}</p>
        </div>
      </div>

      <Target target={target} />
      {waitingForAd ? (
        <p className="-mt-3 text-sm text-ink-muted">
          Paste an ad to see how well your CV matches it.
        </p>
      ) : null}

      <ul aria-label="Score by part" className="space-y-3">
        {report.categories.map((part) => (
          <li key={part.id} title={part.note}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium">{part.label}</span>
              <span className="text-ink-muted tabular-nums">
                {part.points}/{part.max}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/8">
              <div
                className={`h-full rounded-full transition-[width] duration-500 ${
                  part.score >= 85
                    ? "bg-success"
                    : part.score >= 60
                      ? "bg-accent"
                      : "bg-danger"
                }`}
                style={{ width: `${part.score}%` }}
              />
            </div>
          </li>
        ))}
      </ul>

      {report.match ? (
        <section aria-labelledby="keywords-title">
          <h3 id="keywords-title" className="text-sm font-medium">
            Keywords from the ad{" "}
            <span className="font-normal text-ink-muted tabular-nums">
              {report.match.keywords.matched.length} of{" "}
              {report.match.keywords.matched.length +
                report.match.keywords.missing.length}
            </span>
          </h3>
          {report.match.keywords.matched.length +
            report.match.keywords.missing.length ===
          0 ? (
            <p className="mt-1.5 text-sm text-ink-muted">
              No technical skills recognised in this ad.
            </p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {report.match.keywords.matched.map((keyword) => (
                <li key={keyword}>
                  <Badge tone="success">
                    <Check className="size-3" strokeWidth={3} aria-hidden />
                    {keyword}
                  </Badge>
                </li>
              ))}
              {report.match.keywords.missing.map((keyword) => (
                <li key={keyword}>
                  <span className="inline-flex items-center gap-1 rounded-full bg-ink/5 py-0.5 pr-1 pl-2.5 text-xs font-medium text-ink-muted">
                    <X className="size-3" aria-hidden />
                    {keyword}
                    <button
                      type="button"
                      onClick={() => addSkill(keyword)}
                      aria-label={`I have ${keyword}: add it to my skills`}
                      title="I have this skill: add it"
                      className="ml-0.5 grid size-5 place-items-center rounded-full bg-surface text-ink ring-1 ring-line hover:ring-ink/30"
                    >
                      <Plus className="size-3" aria-hidden />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {report.match.keywords.missing.length > 0 ? (
            <p className="mt-2 text-xs leading-5 text-ink-muted">
              Add only what you can talk about in an interview. A skill you used
              in a project counts.
            </p>
          ) : null}
        </section>
      ) : null}

      <section aria-labelledby="fix-title">
        <div className="flex items-baseline justify-between">
          <h3 id="fix-title" className="text-sm font-medium">
            {failed.length === 0
              ? "Nothing to fix"
              : `${failed.length} thing${failed.length === 1 ? "" : "s"} to fix`}
          </h3>
          {failed.length > 0 ? (
            <span className="text-xs text-ink-muted">Biggest gain first</span>
          ) : null}
        </div>

        {bulletFixes > 0 ? (
          <button
            type="button"
            className={`${btn.accent} mt-3 h-11 w-full justify-between px-5`}
            onClick={() => review.open({ area: "cv" })}
          >
            Fix {bulletFixes} bullet{bulletFixes === 1 ? "" : "s"} now
            <ArrowRight className="size-4" aria-hidden />
          </button>
        ) : null}

        {failed.length > 0 ? (
          <ul className={`mt-3 ${listClass}`}>
            {failed.map((check) => (
              <li key={check.id} className="py-3.5">
                <p className="flex items-start gap-2.5 text-sm font-medium">
                  <span
                    aria-hidden
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${SEVERITY_DOT[check.severity]}`}
                  />
                  <span>
                    {check.label}
                    <span className="sr-only">, {check.severity}</span>
                  </span>
                </p>
                {check.fix ? (
                  <p className="mt-1 pl-[18px] text-sm text-ink-muted">
                    {check.fix}
                  </p>
                ) : null}
                {check.items &&
                check.items.length > 0 &&
                check.id !== "keywords" ? (
                  <Disclosure
                    className="pl-[10px]"
                    summary={`Show ${check.items.length === 1 ? "it" : `all ${check.items.length}`}`}
                  >
                    <ul className="space-y-1 pl-6 text-sm text-ink-muted">
                      {check.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </Disclosure>
                ) : null}
                {IN_REVIEW.has(check.id) &&
                bulletFixes > 0 ? null : check.id === "keywords" ||
                  check.id === "soft" ? null : (
                  <Link
                    href="/profile"
                    className="mt-1 ml-[18px] inline-flex items-center gap-1 text-sm font-medium text-accent-strong underline-offset-2 hover:underline"
                  >
                    <Pencil className="size-3.5" aria-hidden />
                    Fix it in your profile
                  </Link>
                )}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <Disclosure summary="What an ATS reads from your CV">
        <dl className="space-y-2.5 pl-6 text-sm">
          {(
            [
              ["Name", report.parsed.name || null],
              ["Email", report.parsed.email],
              ["Phone", report.parsed.phone],
              ["Links", report.parsed.links.join(", ") || null],
              ["Sections", report.parsed.sections.join(", ") || null],
              [
                "Roles",
                report.parsed.positions.length
                  ? report.parsed.positions
                      .map((entry) => `${entry.title} (${entry.dates})`)
                      .join("; ")
                  : null,
              ],
              [
                "Education",
                report.parsed.education.length
                  ? report.parsed.education
                      .map((entry) => `${entry.title} (${entry.dates})`)
                      .join("; ")
                  : null,
              ],
              [
                "Skills",
                report.parsed.skills.length
                  ? `${report.parsed.skills.length}: ${report.parsed.skills.join(", ")}`
                  : null,
              ],
              ["Words", String(report.parsed.words)],
            ] as const
          ).map(([label, value]) => (
            <div
              key={label}
              className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2"
            >
              <dt className="text-ink-muted">{label}</dt>
              <dd className={value ? "wrap-break-word" : "text-danger"}>
                {value ?? "Not found"}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 pl-6 text-xs leading-5 text-ink-muted">
          Read from the CV&apos;s own text, the way a parser does. Your PDF and
          DOCX carry this same text.
        </p>
      </Disclosure>

      {passed.length > 0 ? (
        <Disclosure
          summary={`${passed.length} check${passed.length === 1 ? "" : "s"} passed`}
        >
          <ul className="space-y-2 pl-6 text-sm text-ink-muted">
            {passed.map((check) => (
              <li key={check.id} className="flex gap-2">
                <Check
                  className="mt-0.5 size-4 shrink-0 text-success"
                  aria-hidden
                />
                {check.label}
              </li>
            ))}
            <li className="flex gap-2">
              <Check
                className="mt-0.5 size-4 shrink-0 text-success"
                aria-hidden
              />
              One column, standard headings, a standard font (every template)
            </li>
          </ul>
        </Disclosure>
      ) : null}
    </div>
  );
}
