"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  FileText,
  Settings2,
} from "lucide-react";
import posthog from "posthog-js";
import { useEffect, useMemo, useRef, useState } from "react";
import { atsReport } from "@/lib/core/ats";
import {
  CV_TEMPLATES,
  type CvOptions,
  type CvSectionId,
  cvPlainText,
  DEFAULT_ORDER,
  SECTION_NAMES,
  withTemplate,
} from "@/lib/core/cv-layout";
import type { Profile } from "@/lib/core/types";
import { saveFile } from "@/lib/download";
import { setCvMarks, setCvOptions, useCvPrefs } from "@/lib/state/cv-prefs";
import { notify } from "@/lib/state/notices";
import { useAppState } from "@/lib/state/store";
import { ColourPicker } from "../colour-picker";
import { CvDocument } from "../cv-document";
import { ScreenMotion } from "../motion";
import { btn, Disclosure, PageHeader, Segmented } from "../ui";
import { AtsPanel, VERDICT } from "./cv-ats";

/*
 * The CV: the page itself, built from the profile in an ATS-safe template
 * the student styles, and beside it the ATS check (cv-ats.tsx). Exports to
 * PDF (the browser's print, real text), DOCX and plain text.
 */

/** Page sizes in CSS pixels (96 per inch), and the 16 mm print margin. */
const PAGES = {
  a4: { width: 794, height: 1123, label: "A4" },
  letter: { width: 816, height: 1056, label: "US Letter" },
};
const MARGIN = 60;

const CV_COLOURS = [
  "#1d4ed8",
  "#0f766e",
  "#7c3aed",
  "#b91c1c",
  "#c2410c",
  "#1a1613",
];

function fileBase(profile: Profile) {
  return (profile.fullName.trim() || "CV").split(/\s+/).join("_");
}

export function CvScreen() {
  const { profile, jobAds } = useAppState();
  const { options, target, marks: showMarks } = useCvPrefs();
  const [docxBusy, setDocxBusy] = useState(false);

  const job =
    target.kind === "job"
      ? (jobAds.find((item) => item.id === target.id) ?? null)
      : target.kind === "paste"
        ? { title: target.title, text: target.text }
        : null;
  const jobTitle = job?.title ?? "";
  const jobText = job?.text ?? "";
  const report = useMemo(
    () =>
      atsReport(profile, {
        job: jobText.trim() ? { title: jobTitle, text: jobText } : null,
        options,
      }),
    [profile, jobTitle, jobText, options],
  );

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(cvPlainText(profile, options));
      notify("Copied your CV as plain text, for application forms.", "success");
    } catch {
      notify("Copying was blocked. Use the PDF or DOCX instead.");
    }
  };

  const docx = async () => {
    setDocxBusy(true);
    try {
      const { cvDocx } = await import("@/lib/cv-docx");
      saveFile(await cvDocx(profile, options), `${fileBase(profile)}_CV.docx`);
      posthog.capture("cv_exported", {
        format: "docx",
        template: options.template,
      });
    } catch (error) {
      console.error("DOCX export failed", error);
      notify("The Word file could not be made. Try the PDF.");
    }
    setDocxBusy(false);
  };

  const pdf = () => {
    posthog.capture("cv_exported", {
      format: "pdf",
      template: options.template,
    });
    window.print();
  };

  return (
    <ScreenMotion id="cv" className="space-y-8">
      {/* The printed page follows the chosen paper size. */}
      <style>{`@media print { @page { size: ${options.page === "letter" ? "letter" : "A4"}; margin: 16mm; } }`}</style>
      <PageHeader
        title="CV"
        stat={`${report.score}/100`}
        statLabel={`ATS score · ${VERDICT[report.verdict].short}`}
        actions={
          <>
            <button type="button" className={btn.secondary} onClick={copyText}>
              <Copy className="size-4" aria-hidden />
              Copy as text
            </button>
            <button
              type="button"
              className={btn.secondary}
              onClick={docx}
              disabled={docxBusy}
            >
              <FileText className="size-4" aria-hidden />
              {docxBusy ? "Making DOCX…" : "DOCX"}
            </button>
            <button type="button" className={btn.primary} onClick={pdf}>
              <Download className="size-4" aria-hidden />
              Download PDF
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_23rem] xl:gap-10">
        <div className="min-w-0 space-y-4">
          <DesignBar profile={profile} options={options} marks={showMarks} />
          <CvPaper
            profile={profile}
            options={options}
            marks={showMarks ? report.marks : undefined}
            words={report.stats.words}
          />
        </div>

        <aside
          data-motion="tile"
          data-motion-hide
          aria-label="ATS check"
          className="h-fit xl:sticky xl:top-24 print:hidden"
        >
          <AtsPanel report={report} target={target} />
        </aside>
      </div>
    </ScreenMotion>
  );
}

/* ---------------------------------------------------------- design --- */

/** A small live picture of the CV in a template. */
function TemplateThumb({
  profile,
  options,
}: {
  profile: Profile;
  options: CvOptions;
}) {
  const scale = 0.13;
  const page = PAGES[options.page];
  return (
    <div
      aria-hidden
      className="relative w-full overflow-hidden rounded-md bg-white ring-1 ring-line"
      style={{ aspectRatio: `${page.width} / ${page.height}` }}
    >
      <div
        className="pointer-events-none absolute top-0 left-0 origin-top-left"
        style={{
          width: page.width,
          padding: MARGIN,
          transform: `scale(${scale})`,
        }}
      >
        <CvDocument profile={profile} options={options} />
      </div>
    </div>
  );
}

function DesignBar({
  profile,
  options,
  marks,
}: {
  profile: Profile;
  options: CvOptions;
  marks: boolean;
}) {
  const usesColour =
    options.template === "modern" || options.template === "technical";
  const order = [
    ...options.order,
    ...DEFAULT_ORDER.filter((id) => !options.order.includes(id)),
  ];
  const move = (id: CvSectionId, by: number) => {
    const next = [...order];
    const from = next.indexOf(id);
    const to = from + by;
    if (to < 0 || to >= next.length) return;
    [next[from], next[to]] = [next[to], next[from]];
    setCvOptions({ order: next });
  };
  const toggle = (id: CvSectionId) =>
    setCvOptions({
      hidden: options.hidden.includes(id)
        ? options.hidden.filter((item) => item !== id)
        : [...options.hidden, id],
    });

  return (
    <div className="space-y-4 print:hidden" data-motion="tile" data-motion-hide>
      <div
        role="radiogroup"
        aria-label="Template"
        className="grid grid-cols-3 gap-2.5 sm:grid-cols-5"
      >
        {CV_TEMPLATES.map((template) => {
          const active = options.template === template.id;
          return (
            <button
              key={template.id}
              type="button"
              role="radio"
              aria-checked={active}
              title={template.note}
              onClick={() => setCvOptions(withTemplate(options, template.id))}
              className={`group rounded-xl p-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                active
                  ? "bg-surface ring-2 ring-ink"
                  : "ring-1 ring-line hover:ring-ink/30"
              }`}
            >
              <TemplateThumb
                profile={profile}
                options={withTemplate(options, template.id)}
              />
              <span className="mt-1.5 flex items-center gap-1 px-0.5 text-[13px] font-medium">
                {template.name}
                {active ? (
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {usesColour ? (
          <ColourPicker
            label="CV colour"
            colours={CV_COLOURS}
            value={options.colour}
            onChange={(colour) => setCvOptions({ colour })}
          />
        ) : null}
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            role="switch"
            checked={marks}
            onChange={(event) => setCvMarks(event.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="relative h-6 w-10 rounded-full bg-ink/15 transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-accent after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-surface after:shadow after:transition-transform peer-checked:after:translate-x-4"
          />
          Show issues on the page
        </label>
      </div>

      <Disclosure
        summary={
          <span className="inline-flex items-center gap-2">
            <Settings2 className="size-4" aria-hidden />
            Font, size, paper and sections
          </span>
        }
      >
        <div className="grid gap-x-8 gap-y-5 pt-2 pl-6 sm:grid-cols-2">
          <div className="space-y-4">
            {(
              [
                {
                  label: "Font",
                  key: "font",
                  options: [
                    { value: "sans", label: "Sans" },
                    { value: "serif", label: "Serif" },
                  ],
                },
                {
                  label: "Size",
                  key: "size",
                  options: [
                    { value: "small", label: "Small" },
                    { value: "normal", label: "Normal" },
                    { value: "large", label: "Large" },
                  ],
                },
                {
                  label: "Paper",
                  key: "page",
                  options: [
                    { value: "a4", label: "A4" },
                    { value: "letter", label: "US Letter" },
                  ],
                },
                {
                  label: "Skills",
                  key: "skills",
                  options: [
                    { value: "line", label: "One line" },
                    { value: "grouped", label: "By kind" },
                  ],
                },
              ] as const
            ).map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-3"
              >
                <span className="text-sm text-ink-muted">{row.label}</span>
                <Segmented
                  label={row.label}
                  value={options[row.key] as string}
                  options={row.options}
                  onChange={(value) =>
                    setCvOptions({ [row.key]: value } as Partial<CvOptions>)
                  }
                />
              </div>
            ))}
          </div>
          <div>
            <p className="text-sm text-ink-muted">Sections, in order</p>
            <ul className="mt-2 space-y-1">
              {order.map((id, index) => {
                const shown = !options.hidden.includes(id);
                return (
                  <li key={id} className="flex items-center gap-1.5">
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-sm">
                      <input
                        type="checkbox"
                        checked={shown}
                        onChange={() => toggle(id)}
                        className="size-4 accent-accent"
                      />
                      <span
                        className={shown ? "" : "text-ink-muted line-through"}
                      >
                        {SECTION_NAMES[id]}
                      </span>
                    </label>
                    <button
                      type="button"
                      className={`${btn.icon} size-8`}
                      aria-label={`Move ${SECTION_NAMES[id]} up`}
                      disabled={index === 0}
                      onClick={() => move(id, -1)}
                    >
                      <ArrowUp className="size-3.5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className={`${btn.icon} size-8`}
                      aria-label={`Move ${SECTION_NAMES[id]} down`}
                      disabled={index === order.length - 1}
                      onClick={() => move(id, 1)}
                    >
                      <ArrowDown className="size-3.5" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Disclosure>
    </div>
  );
}

/* ----------------------------------------------------------- the page --- */

/**
 * The page at true paper size, scaled to fit, with where page 2 would
 * start. Printing drops the scale and margins: the browser's 16 mm @page
 * margins match the ones drawn here, so the PDF breaks in the same place.
 */
function CvPaper({
  profile,
  options,
  marks,
  words,
}: {
  profile: Profile;
  options: CvOptions;
  marks?: Record<string, string[]>;
  words: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(700);
  const [height, setHeight] = useState(0);
  const page = PAGES[options.page];
  const usable = page.height - MARGIN * 2;

  useEffect(() => {
    const outer = box.current;
    const inner = content.current;
    if (!outer || !inner) return;
    const observer = new ResizeObserver(() => {
      setWidth(outer.clientWidth || 700);
      setHeight(inner.offsetHeight);
    });
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  const scale = Math.min(1, width / page.width);
  const pages = Math.max(1, Math.ceil((height - 1) / usable));
  const sheet = pages * page.height;
  const oneDesired = profile.experienceLevel !== "junior";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm print:hidden">
        {pages === 1 ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-success">
            <Check className="size-4" strokeWidth={2.5} aria-hidden />
            Fits on one page
          </span>
        ) : (
          <span
            className={`font-medium ${oneDesired ? "text-accent-strong" : "text-ink"}`}
          >
            {pages} pages
            {oneDesired ? (
              <span className="font-normal text-ink-muted">
                {" "}
                · aim for one: try Compact, a smaller size, or hide a section
              </span>
            ) : null}
          </span>
        )}
        <span className="text-ink-muted tabular-nums">
          {page.label} · {words} words
        </span>
      </div>

      <div
        data-motion="tile"
        data-motion-hide
        className="rounded-[1.75rem] bg-sand p-3 sm:p-5 print:rounded-none print:bg-transparent print:p-0"
      >
        <div ref={box} className="w-full">
          <div
            className="relative mx-auto print:h-auto! print:w-auto!"
            style={{ width: page.width * scale, height: sheet * scale }}
          >
            <div
              className="absolute top-0 left-0 origin-top-left bg-white shadow-lift print:static print:min-h-0! print:w-auto! print:transform-none! print:p-0! print:shadow-none"
              style={{
                width: page.width,
                minHeight: sheet,
                padding: MARGIN,
                transform: `scale(${scale})`,
              }}
            >
              <div ref={content}>
                <CvDocument profile={profile} options={options} marks={marks} />
              </div>
              {Array.from({ length: pages - 1 }, (_, index) => (
                <div
                  key={index}
                  aria-hidden
                  className="absolute right-0 left-0 border-t-2 border-dashed border-ink/20 print:hidden"
                  // Where the printed text moves to the next page.
                  style={{ top: MARGIN + usable * (index + 1) }}
                >
                  <span className="absolute -top-3 right-4 rounded-full bg-sand px-2.5 py-0.5 text-[13px] font-medium text-ink-muted">
                    Page {index + 2}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
