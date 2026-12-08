"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  CircleDashed,
  ExternalLink,
  FileUp,
  Trash2,
} from "lucide-react";
import posthog from "posthog-js";
import { useState } from "react";
import { ACCEPTED, formatBytes } from "@/lib/compress";
import { type DocType, docSpecs } from "@/lib/state/catalog";
import {
  openDocument,
  removeDocument,
  uploadDocument,
} from "@/lib/state/documents";
import { requiredDocs } from "@/lib/state/selectors";
import { ask } from "@/lib/state/questions";
import { updateAppState, useAppState } from "@/lib/state/store";
import { ScreenMotion } from "../motion";
import { btn, DemoNote, Disclosure, listClass, PageHeader } from "../ui";

/** Before compression; large scans shrink a lot. */
const MAX_INPUT_BYTES = 40 * 1024 * 1024;

export function DocumentsScreen() {
  const state = useAppState();
  const { documents, nonEu } = state;
  const [error, setError] = useState<string | null>(null);
  // What each row is doing right now ("Compressing…"), by document type.
  const [busy, setBusy] = useState<Partial<Record<DocType, string>>>({});
  const [order, setOrder] = useState<string[]>([]);
  const [mergedNote, setMergedNote] = useState(false);

  const specs = docSpecs.filter((spec) => !spec.nonEuOnly || nonEu);
  const required = requiredDocs(state);
  const uploadedRequired = required.filter(
    (spec) => documents[spec.type],
  ).length;

  // The merged PDF: cover letter, CV, then every uploaded document.
  const parts = [
    "Cover letter",
    "CV",
    ...specs.filter((spec) => documents[spec.type]).map((spec) => spec.label),
  ];
  const ordered = [
    ...order.filter((part) => parts.includes(part)),
    ...parts.filter((part) => !order.includes(part)),
  ];
  const move = (index: number, by: number) => {
    const next = [...ordered];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    setOrder(next);
  };

  const labelOf = (type: DocType) =>
    docSpecs.find((spec) => spec.type === type)?.label ?? "document";

  const setStep = (type: DocType, step: string | null) =>
    setBusy((current) => {
      const next = { ...current };
      if (step) next[type] = step;
      else delete next[type];
      return next;
    });

  const upload = async (type: DocType, file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setError(`${file.name}: only PDF, JPG, PNG and WebP files.`);
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setError(`${file.name} is larger than 40 MB.`);
      return;
    }
    setError(null);
    const current = documents[type];
    const replacing = Boolean(current);
    // The file already there is deleted when the new one is stored.
    if (
      current &&
      !(await ask.replaceDocument(
        labelOf(type),
        current.standardName,
        file.name,
      ))
    ) {
      return;
    }
    await uploadDocument(type, file, (step) => setStep(type, step));
    setStep(type, null);
    posthog.capture("document_uploaded", {
      document_type: type,
      replacing,
    });
  };

  const remove = async (type: DocType) => {
    const current = documents[type];
    if (
      current &&
      !(await ask.deleteDocument(labelOf(type), current.standardName))
    ) {
      return;
    }
    setStep(type, "Removing…");
    await removeDocument(type);
    setStep(type, null);
  };

  return (
    <ScreenMotion id="documents" className="space-y-8">
      <PageHeader
        title="Documents"
        stat={`${uploadedRequired}/${required.length}`}
        statLabel="required uploaded"
        actions={
          <button
            type="button"
            className={btn.secondary}
            onClick={() => setMergedNote(true)}
          >
            Create merged PDF
          </button>
        }
      />

      {error ? (
        <p
          role="alert"
          className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      {mergedNote ? (
        <DemoNote>
          Merging into one PDF comes next. Your files are stored and can be
          opened one by one.
        </DemoNote>
      ) : null}

      <section data-motion="tile" data-motion-hide aria-label="Documents">
        <ul className={listClass}>
          {specs.map((spec) => {
            const file = documents[spec.type];
            const step = busy[spec.type];
            return (
              <li
                key={spec.type}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4"
              >
                <span
                  aria-hidden
                  className={`grid size-9 shrink-0 place-items-center rounded-full ${
                    file
                      ? "bg-success-soft text-success"
                      : "bg-ink/5 text-ink-muted"
                  }`}
                >
                  {file ? (
                    <Check className="size-4" strokeWidth={2.5} />
                  ) : (
                    <CircleDashed className="size-4" />
                  )}
                </span>
                <span className="min-w-0 flex-1 basis-48">
                  <span className="block text-[15px] font-medium">
                    {spec.label}
                    {!spec.required ? (
                      <span className="ml-2 text-sm font-normal text-ink-muted">
                        optional
                      </span>
                    ) : null}
                  </span>
                  <span className="block truncate text-sm text-ink-muted">
                    {step ? (
                      <span aria-live="polite">{step}</span>
                    ) : file ? (
                      <>
                        <span className="font-mono text-xs text-ink">
                          {file.standardName}
                        </span>{" "}
                        · {formatBytes(file.size)}
                        {file.size < file.originalSize
                          ? ` (from ${formatBytes(file.originalSize)})`
                          : ""}
                      </>
                    ) : (
                      spec.description
                    )}
                  </span>
                </span>
                <span className="ml-auto flex items-center gap-1">
                  {file ? (
                    <>
                      <button
                        type="button"
                        className={btn.icon}
                        aria-label={`Open ${spec.label}`}
                        disabled={Boolean(step)}
                        onClick={() => void openDocument(spec.type)}
                      >
                        <ExternalLink className="size-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        className={btn.icon}
                        aria-label={`Remove ${spec.label}`}
                        disabled={Boolean(step)}
                        onClick={() => void remove(spec.type)}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    </>
                  ) : null}
                  <label
                    className={`${file || !spec.required ? btn.small : `${btn.primary} h-9`} ${step ? "pointer-events-none opacity-45" : "cursor-pointer"}`}
                  >
                    <FileUp className="size-4" aria-hidden />
                    {file ? "Replace" : "Upload"}
                    <span className="sr-only"> {spec.label}</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      className="sr-only"
                      disabled={Boolean(step)}
                      onChange={(e) => {
                        void upload(spec.type, e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </span>
              </li>
            );
          })}
        </ul>

        <label className="mt-4 flex min-h-10 w-fit cursor-pointer items-center gap-3 text-sm text-ink-muted">
          <input
            type="checkbox"
            className="size-4 accent-[var(--color-accent)]"
            checked={nonEu}
            onChange={(e) =>
              updateAppState((s) => ({ ...s, nonEu: e.target.checked }))
            }
          />
          I need a visa or work permit (non-EU)
        </label>
      </section>

      <Disclosure summary={`Order in the merged PDF · ${ordered.length} files`}>
        <ol className="max-w-md space-y-1 pl-6">
          {ordered.map((part, index) => (
            <li key={part} className="flex items-center gap-2 text-sm">
              <span className="w-5 text-ink-muted tabular-nums">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate">{part}</span>
              <button
                type="button"
                className={`${btn.icon} size-8`}
                aria-label={`Move ${part} up`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUp className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                className={`${btn.icon} size-8`}
                aria-label={`Move ${part} down`}
                disabled={index === ordered.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDown className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ol>
      </Disclosure>
    </ScreenMotion>
  );
}
