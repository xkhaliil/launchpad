"use client";

import {
  Check,
  FileText,
  LoaderCircle,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { type ReactNode, useId, useRef, useState } from "react";
import { readCv } from "@/app/actions/ai";
import {
  type CvImport,
  importCounts,
  normalizeDate,
} from "@/lib/core/cv-import";
import type { Profile } from "@/lib/core/types";
import { CvFileProblem, cvText } from "@/lib/cv-text";
import { toLogin } from "@/lib/state/navigate";
import { LocationField } from "./profile-fields";
import { btn, Field, formatMonth, inputClass, TextArea } from "./ui";

/*
 * Import a CV: choose a file, the browser reads its text, the AI sorts it
 * into profile fields (only what the CV says), and the student checks and
 * edits everything before it is used. Onboarding's first step, and
 * Profile → Import from CV.
 */

type Phase =
  | { name: "pick"; error?: string }
  | { name: "reading"; file: string; step: "text" | "details" }
  | { name: "review"; file: string; read: "ai" | "basic"; note?: string };

export function CvImporter({
  existing,
  applyLabel,
  onApply,
  onSkip,
  skipLabel = "Skip",
}: {
  /** The profile now: fields it already has are kept, and the review says so. */
  existing?: Profile;
  applyLabel: string;
  onApply: (cv: CvImport) => void | Promise<void>;
  onSkip?: () => void;
  skipLabel?: string;
}) {
  const [phase, setPhase] = useState<Phase>({ name: "pick" });
  const [cv, setCv] = useState<CvImport | null>(null);
  const [applying, setApplying] = useState(false);

  const read = async (file: File) => {
    setPhase({ name: "reading", file: file.name, step: "text" });
    let text: string;
    try {
      text = await cvText(file);
    } catch (problem) {
      setPhase({
        name: "pick",
        error:
          problem instanceof CvFileProblem
            ? problem.message
            : "This file could not be read. Try a PDF or Word file.",
      });
      return;
    }
    setPhase({ name: "reading", file: file.name, step: "details" });
    const result = await readCv(text).catch(() => null);
    if (!result || !result.ok) {
      if (result && !result.ok && result.signedOut) toLogin();
      setPhase({
        name: "pick",
        error:
          result && !result.ok
            ? result.error
            : "Launchpad could not be reached. Check your connection and try again.",
      });
      return;
    }
    setCv(result.value.cv);
    setPhase({
      name: "review",
      file: file.name,
      read: result.value.read,
      note:
        result.value.read === "basic"
          ? result.value.keyRefused
            ? "Your AI key was refused, so only your contact details, summary and skills were read. Check the key in Settings, or add the rest below."
            : "Only your contact details, summary and skills could be read automatically. Add your experience and education below, or later in Profile."
          : undefined,
    });
  };

  if (phase.name === "pick") {
    return (
      <Pick
        error={phase.error}
        onFile={read}
        onSkip={onSkip}
        skipLabel={skipLabel}
      />
    );
  }
  if (phase.name === "reading") {
    return <Reading file={phase.file} step={phase.step} />;
  }
  if (!cv) return null;
  return (
    <Review
      cv={cv}
      setCv={setCv}
      existing={existing}
      file={phase.file}
      note={phase.note}
      applying={applying}
      applyLabel={applyLabel}
      onApply={async () => {
        setApplying(true);
        try {
          await onApply(cv);
        } finally {
          setApplying(false);
        }
      }}
      onAgain={() => {
        setCv(null);
        setPhase({ name: "pick" });
      }}
      onSkip={onSkip}
      skipLabel={skipLabel}
    />
  );
}

/* ------------------------------------------------------------- choosing --- */

function Pick({
  error,
  onFile,
  onSkip,
  skipLabel,
}: {
  error?: string;
  onFile: (file: File) => void;
  onSkip?: () => void;
  skipLabel: string;
}) {
  const id = useId();
  const [over, setOver] = useState(false);
  return (
    <div>
      <label
        htmlFor={id}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          const file = event.dataTransfer.files[0];
          if (file) onFile(file);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-12 text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
          over
            ? "border-accent bg-accent-soft"
            : "border-ink/15 bg-paper hover:border-ink/30"
        }`}
      >
        <span className="grid size-14 place-items-center rounded-full bg-ink text-paper">
          <Upload aria-hidden className="size-6" />
        </span>
        <span className="mt-4 text-lg font-medium">
          Drop your CV here, or choose a file
        </span>
        <span className="mt-1 text-sm text-ink-muted">
          PDF or Word (.docx), up to 10 MB
        </span>
        <input
          id={id}
          type="file"
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onFile(file);
          }}
        />
      </label>
      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-2xl bg-danger/8 px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      <p className="mt-4 flex gap-2 text-sm text-ink-muted">
        <Lock aria-hidden className="mt-0.5 size-4 shrink-0" />
        Your file stays on your device: only its text is read, to find your
        details. Nothing is saved until you have checked it.
      </p>
      {onSkip ? (
        <div className="mt-8 flex justify-end">
          <button type="button" className={btn.secondary} onClick={onSkip}>
            {skipLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Reading({ file, step }: { file: string; step: "text" | "details" }) {
  const steps = [
    { id: "text", label: `Reading ${file}` },
    { id: "details", label: "Finding your details" },
  ];
  const at = steps.findIndex((item) => item.id === step);
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-3xl bg-paper px-6 py-10 ring-1 ring-line"
    >
      <ol className="mx-auto max-w-sm space-y-4">
        {steps.map((item, index) => (
          <li key={item.id} className="flex items-center gap-3">
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-full ${
                index < at
                  ? "bg-success-soft text-success"
                  : index === at
                    ? "bg-ink text-paper"
                    : "bg-ink/5 text-ink-muted"
              }`}
            >
              {index < at ? (
                <Check aria-hidden className="size-4" strokeWidth={2.5} />
              ) : index === at ? (
                <LoaderCircle aria-hidden className="size-4 animate-spin" />
              ) : (
                <span className="text-xs">{index + 1}</span>
              )}
            </span>
            <span
              className={`min-w-0 truncate ${index === at ? "font-medium" : index < at ? "" : "text-ink-muted"}`}
            >
              {item.label}
              {index === at ? "…" : ""}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-center text-sm text-ink-muted">
        This takes a few seconds.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------- checking --- */

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <details open className="group/section border-t border-line py-5">
      <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <h3 className="text-base font-medium">
          {title}
          {count !== undefined ? (
            <span className="ml-2 text-sm font-normal text-ink-muted">
              {count}
            </span>
          ) : null}
        </h3>
        <span className="text-sm text-ink-muted group-open/section:hidden">
          Show
        </span>
        <span className="hidden text-sm text-ink-muted group-open/section:inline">
          Hide
        </span>
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function Entry({
  label,
  onRemove,
  children,
}: {
  label: string;
  onRemove: () => void;
  children: ReactNode;
}) {
  return (
    <li className="relative rounded-2xl bg-paper p-4 ring-1 ring-line">
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Leave out ${label}`}
        title="Leave this out"
        className="absolute top-3 right-3 grid size-8 place-items-center rounded-full text-ink-muted hover:bg-danger/10 hover:text-danger focus-visible:outline-2 focus-visible:outline-accent"
      >
        <Trash2 aria-hidden className="size-4" />
      </button>
      <div className="grid grid-cols-1 gap-3 pr-9 sm:grid-cols-2">
        {children}
      </div>
    </li>
  );
}

const lines = (list: string[]) => list.join("\n");

/** "2025-03" as "Mar 2025"; empty stays empty (the placeholder shows). */
const showDate = (value: string | null, present: boolean) =>
  value === null ? (present ? "Present" : "") : value ? formatMonth(value) : "";

/**
 * A date as people write it: "Mar 2025", "03/2025", "2025" or "Present".
 * Stored the way the profile keeps dates once the field is left.
 */
function DateField({
  label,
  value,
  onChange,
  present = false,
}: {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  /** An end date: empty or "Present" means still going. */
  present?: boolean;
}) {
  const [text, setText] = useState(() => showDate(value, present));
  return (
    <Field
      label={label}
      placeholder={present ? "Present" : "Sep 2023"}
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => {
        const typed = text.trim();
        const normal = normalizeDate(typed);
        if (normal === null || (!typed && present)) {
          onChange(null);
          setText(typed ? "Present" : "");
        } else if (normal) {
          onChange(normal);
          setText(showDate(normal, present));
        } else {
          // Not a date we know: kept as written.
          onChange(typed);
        }
      }}
    />
  );
}
const fromLines = (text: string) =>
  text.split("\n").map((line) => line.replace(/^\s*[-•·*]\s*/, "").trimStart());

function Review({
  cv,
  setCv,
  existing,
  file,
  note,
  applying,
  applyLabel,
  onApply,
  onAgain,
  onSkip,
  skipLabel,
}: {
  cv: CvImport;
  setCv: (cv: CvImport) => void;
  existing?: Profile;
  file: string;
  note?: string;
  applying: boolean;
  applyLabel: string;
  onApply: () => void;
  onAgain: () => void;
  onSkip?: () => void;
  skipLabel: string;
}) {
  const [skill, setSkill] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const counts = importCounts(cv);
  const set = <K extends keyof CvImport>(key: K, value: CvImport[K]) =>
    setCv({ ...cv, [key]: value });
  const at = <
    K extends
      | "experiences"
      | "educations"
      | "projects"
      | "certifications"
      | "languages",
  >(
    key: K,
    index: number,
    patch: Partial<CvImport[K][number]>,
  ) =>
    set(
      key,
      cv[key].map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ) as CvImport[K],
    );
  const drop = <
    K extends
      | "experiences"
      | "educations"
      | "projects"
      | "certifications"
      | "languages",
  >(
    key: K,
    index: number,
  ) => set(key, cv[key].filter((_, i) => i !== index) as CvImport[K]);

  /** A field the profile already has keeps its value. */
  const kept = (value: string | undefined) =>
    existing && value?.trim() ? "Your profile has one: it stays" : undefined;

  return (
    <div ref={top}>
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-success-soft px-4 py-3 text-success">
        <p className="flex items-start gap-2 text-sm">
          <FileText aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="font-medium">
              {counts.total} {counts.total === 1 ? "detail" : "details"} found
            </span>{" "}
            in {file}. Check them and change anything, then{" "}
            {applyLabel.toLowerCase()}.
          </span>
        </p>
        <button
          type="button"
          onClick={onAgain}
          className="inline-flex items-center gap-1.5 text-sm font-medium underline-offset-2 hover:underline"
        >
          <RotateCcw aria-hidden className="size-3.5" />
          Another file
        </button>
      </div>
      {note ? (
        <p className="mt-3 rounded-2xl bg-accent-soft px-4 py-3 text-sm text-accent-strong">
          {note}
        </p>
      ) : null}

      <div className="mt-5">
        <Section title="Basics" count={counts.basics}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field
              label="Full name"
              hint={kept(existing?.fullName)}
              value={cv.fullName}
              onChange={(e) => set("fullName", e.target.value)}
            />
            <Field
              label="Headline"
              hint={kept(existing?.headline)}
              value={cv.headline}
              onChange={(e) => set("headline", e.target.value)}
            />
            <Field
              label="Email"
              type="email"
              hint={kept(existing?.email)}
              value={cv.email}
              onChange={(e) => set("email", e.target.value)}
            />
            <Field
              label="Phone"
              type="tel"
              hint={kept(existing?.phone)}
              value={cv.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
            <LocationField
              hint={kept(existing?.location)}
              value={cv.location}
              onChange={(location) => set("location", location)}
            />
            <Field
              label="LinkedIn"
              hint={kept(existing?.links.linkedin)}
              value={cv.links.linkedin ?? ""}
              onChange={(e) =>
                set("links", { ...cv.links, linkedin: e.target.value })
              }
            />
            <Field
              label="GitHub"
              hint={kept(existing?.links.github)}
              value={cv.links.github ?? ""}
              onChange={(e) =>
                set("links", { ...cv.links, github: e.target.value })
              }
            />
            <Field
              label="Website"
              hint={kept(existing?.links.website)}
              value={cv.links.website ?? ""}
              onChange={(e) =>
                set("links", { ...cv.links, website: e.target.value })
              }
            />
            <TextArea
              className="sm:col-span-2"
              label="Summary"
              hint={kept(existing?.summary)}
              rows={3}
              value={cv.summary}
              onChange={(e) => set("summary", e.target.value)}
            />
          </div>
        </Section>

        {cv.experiences.length > 0 ? (
          <Section title="Experience" count={cv.experiences.length}>
            <ul className="space-y-3">
              {cv.experiences.map((item, index) => (
                <Entry
                  key={index}
                  label={item.title || item.company || "this job"}
                  onRemove={() => drop("experiences", index)}
                >
                  <Field
                    label="Job title"
                    value={item.title}
                    onChange={(e) =>
                      at("experiences", index, { title: e.target.value })
                    }
                  />
                  <Field
                    label="Company"
                    value={item.company}
                    onChange={(e) =>
                      at("experiences", index, { company: e.target.value })
                    }
                  />
                  <Field
                    label="Location"
                    value={item.location}
                    onChange={(e) =>
                      at("experiences", index, { location: e.target.value })
                    }
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <DateField
                      label="Start"
                      value={item.start}
                      onChange={(start) =>
                        at("experiences", index, { start: start ?? "" })
                      }
                    />
                    <DateField
                      label="End"
                      present
                      value={item.end}
                      onChange={(end) => at("experiences", index, { end })}
                    />
                  </div>
                  <TextArea
                    className="sm:col-span-2"
                    label="What you did"
                    hint="One point per line"
                    rows={Math.min(6, Math.max(2, item.bullets.length))}
                    value={lines(item.bullets)}
                    onChange={(e) =>
                      at("experiences", index, {
                        bullets: fromLines(e.target.value),
                      })
                    }
                  />
                </Entry>
              ))}
            </ul>
          </Section>
        ) : null}

        {cv.educations.length > 0 ? (
          <Section title="Education" count={cv.educations.length}>
            <ul className="space-y-3">
              {cv.educations.map((item, index) => (
                <Entry
                  key={index}
                  label={item.school || item.degree || "this education"}
                  onRemove={() => drop("educations", index)}
                >
                  <Field
                    className="sm:col-span-2"
                    label="School or university"
                    value={item.school}
                    onChange={(e) =>
                      at("educations", index, { school: e.target.value })
                    }
                  />
                  <Field
                    label="Degree"
                    value={item.degree}
                    onChange={(e) =>
                      at("educations", index, { degree: e.target.value })
                    }
                  />
                  <Field
                    label="Field of study"
                    value={item.field}
                    onChange={(e) =>
                      at("educations", index, { field: e.target.value })
                    }
                  />
                  <div className="grid grid-cols-2 gap-3 sm:col-span-2">
                    <DateField
                      label="Start"
                      value={item.start}
                      onChange={(start) =>
                        at("educations", index, { start: start ?? "" })
                      }
                    />
                    <DateField
                      label="End"
                      present
                      value={item.end}
                      onChange={(end) => at("educations", index, { end })}
                    />
                  </div>
                </Entry>
              ))}
            </ul>
          </Section>
        ) : null}

        {cv.projects.length > 0 ? (
          <Section title="Projects" count={cv.projects.length}>
            <ul className="space-y-3">
              {cv.projects.map((item, index) => (
                <Entry
                  key={index}
                  label={item.name || "this project"}
                  onRemove={() => drop("projects", index)}
                >
                  <Field
                    label="Name"
                    value={item.name}
                    onChange={(e) =>
                      at("projects", index, { name: e.target.value })
                    }
                  />
                  <Field
                    label="Technologies"
                    hint="Separated by commas"
                    value={item.tech.join(", ")}
                    onChange={(e) =>
                      at("projects", index, {
                        tech: e.target.value
                          .split(",")
                          .map((tech) => tech.trimStart()),
                      })
                    }
                  />
                  <TextArea
                    className="sm:col-span-2"
                    label="Description"
                    rows={2}
                    value={item.description}
                    onChange={(e) =>
                      at("projects", index, { description: e.target.value })
                    }
                  />
                  {item.bullets.length ? (
                    <TextArea
                      className="sm:col-span-2"
                      label="Points"
                      hint="One per line"
                      rows={Math.min(5, item.bullets.length)}
                      value={lines(item.bullets)}
                      onChange={(e) =>
                        at("projects", index, {
                          bullets: fromLines(e.target.value),
                        })
                      }
                    />
                  ) : null}
                </Entry>
              ))}
            </ul>
          </Section>
        ) : null}

        <Section title="Skills" count={cv.skills.length}>
          <ul className="flex flex-wrap gap-2">
            {cv.skills.map((name) => (
              <li key={name}>
                <span className="inline-flex min-h-9 items-center gap-1 rounded-full bg-ink py-1 pr-1 pl-3.5 text-sm text-paper">
                  {name}
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        "skills",
                        cv.skills.filter((item) => item !== name),
                      )
                    }
                    aria-label={`Leave out ${name}`}
                    className="grid size-7 place-items-center rounded-full hover:bg-paper/15"
                  >
                    <X aria-hidden className="size-3.5" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const name = skill.trim();
              if (
                name &&
                !cv.skills.some(
                  (item) => item.toLowerCase() === name.toLowerCase(),
                )
              ) {
                set("skills", [...cv.skills, name]);
              }
              setSkill("");
            }}
          >
            <label className="sr-only" htmlFor="cv-import-skill">
              Add a skill
            </label>
            <input
              id="cv-import-skill"
              value={skill}
              onChange={(event) => setSkill(event.target.value)}
              placeholder="Add a skill"
              className={`${inputClass} h-10 max-w-xs`}
            />
            <button
              type="submit"
              className={`${btn.secondary}`}
              disabled={!skill.trim()}
            >
              <Plus aria-hidden className="size-4" /> Add
            </button>
          </form>
        </Section>

        {cv.languages.length + cv.certifications.length > 0 ? (
          <Section
            title="Languages and certifications"
            count={cv.languages.length + cv.certifications.length}
          >
            <ul className="space-y-2">
              {cv.languages.map((item, index) => (
                <li key={`language-${index}`} className="flex items-end gap-2">
                  <Field
                    className="flex-1"
                    label="Language"
                    value={item.name}
                    onChange={(e) =>
                      at("languages", index, { name: e.target.value })
                    }
                  />
                  <Field
                    className="flex-1"
                    label="Level"
                    value={item.level}
                    onChange={(e) =>
                      at("languages", index, { level: e.target.value })
                    }
                  />
                  <button
                    type="button"
                    onClick={() => drop("languages", index)}
                    aria-label={`Leave out ${item.name}`}
                    className="mb-1 grid size-9 place-items-center rounded-full text-ink-muted hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </button>
                </li>
              ))}
              {cv.certifications.map((item, index) => (
                <li
                  key={`certification-${index}`}
                  className="flex items-end gap-2"
                >
                  <Field
                    className="flex-[2]"
                    label="Certification"
                    value={item.name}
                    onChange={(e) =>
                      at("certifications", index, { name: e.target.value })
                    }
                  />
                  <Field
                    className="flex-1"
                    label="Issuer"
                    value={item.issuer}
                    onChange={(e) =>
                      at("certifications", index, { issuer: e.target.value })
                    }
                  />
                  <button
                    type="button"
                    onClick={() => drop("certifications", index)}
                    aria-label={`Leave out ${item.name}`}
                    className="mb-1 grid size-9 place-items-center rounded-full text-ink-muted hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
        {onSkip ? (
          <button type="button" className={btn.ghost} onClick={onSkip}>
            {skipLabel}
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          className={btn.accent}
          onClick={onApply}
          disabled={applying}
        >
          {applying ? (
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
          ) : (
            <Check aria-hidden className="size-4" />
          )}
          {applyLabel}
        </button>
      </div>
      <p className="mt-3 text-right text-xs text-ink-muted">
        {existing
          ? "Only empty fields are filled, and new entries added: nothing you have is replaced."
          : "You can change all of this later in Profile."}
      </p>
    </div>
  );
}
