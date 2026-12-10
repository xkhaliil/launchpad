"use client";

import { FileUp, X } from "lucide-react";
import posthog from "posthog-js";
import { useEffect, useRef, useState } from "react";
import { importCounts, mergeImport } from "@/lib/core/cv-import";
import { notify } from "@/lib/state/notices";
import { newId, updateProfile, useAppState } from "@/lib/state/store";
import { CvImporter } from "./cv-import";
import { btn } from "./ui";

/**
 * Profile → Import from CV: the same import as onboarding, in a dialog.
 * It fills empty fields and adds new entries; nothing is replaced.
 */
export function ImportCvButton() {
  const { profile } = useAppState();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={btn.secondary}
        onClick={() => setOpen(true)}
      >
        <FileUp aria-hidden className="size-4" />
        Import from CV
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="cv-import-title"
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-3xl bg-surface p-0 text-ink shadow-float ring-1 ring-line backdrop:bg-ink/45 backdrop:backdrop-blur-[2px]"
      >
        {open ? (
          <div className="p-6 sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="cv-import-title"
                  className="text-2xl font-medium tracking-tight"
                >
                  Import from your CV
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Fills the empty parts of your profile and adds what is new.
                  You check everything first.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className={btn.icon}
              >
                <X aria-hidden className="size-4.5" />
              </button>
            </div>
            <CvImporter
              existing={profile}
              applyLabel="Add to my profile"
              onApply={(cv) => {
                let added: string[] = [];
                updateProfile((current) => {
                  const result = mergeImport(current, cv, newId);
                  added = result.added;
                  return result.profile;
                });
                const counts = importCounts(cv);
                posthog.capture("cv_imported", {
                  where: "profile",
                  experiences: counts.experiences,
                  educations: counts.educations,
                  skills: counts.skills,
                });
                notify(
                  added.length
                    ? `Added from your CV: ${added.join(", ")}.`
                    : "Nothing new to add: your profile already has all of it.",
                  "success",
                );
                setOpen(false);
              }}
            />
          </div>
        ) : null}
      </dialog>
    </>
  );
}
