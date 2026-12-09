"use client";

import { useSyncExternalStore } from "react";
import { type CvOptions, defaultCvOptions } from "@/lib/core/cv-layout";

/*
 * How the student set up their CV page (template, colour, sections…) and
 * what they check it against, kept in this browser so it stays as they left
 * it. Presentation only: the facts live in the profile.
 */

export type AtsTarget =
  | { kind: "general" }
  | { kind: "job"; id: string }
  | { kind: "paste"; title: string; text: string };

type CvPrefs = { options: CvOptions; target: AtsTarget; marks: boolean };

const KEY = "launchpad-cv";
const DEFAULTS: CvPrefs = {
  options: defaultCvOptions,
  target: { kind: "general" },
  marks: true,
};

let prefs: CvPrefs | null = null;
const listeners = new Set<() => void>();

function current(): CvPrefs {
  if (prefs) return prefs;
  try {
    const saved = JSON.parse(
      window.localStorage.getItem(KEY) ?? "null",
    ) as Partial<CvPrefs> | null;
    prefs = saved
      ? {
          ...DEFAULTS,
          ...saved,
          options: { ...defaultCvOptions, ...saved.options },
        }
      : DEFAULTS;
  } catch {
    prefs = DEFAULTS;
  }
  return prefs;
}

function save(next: CvPrefs) {
  prefs = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or storage full: it still works until the page closes.
  }
  for (const listener of listeners) listener();
}

export function useCvPrefs(): CvPrefs {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    current,
    () => DEFAULTS,
  );
}

export function setCvOptions(patch: Partial<CvOptions>) {
  const now = current();
  save({ ...now, options: { ...now.options, ...patch } });
}

export function setAtsTarget(target: AtsTarget) {
  save({ ...current(), target });
}

export function setCvMarks(marks: boolean) {
  save({ ...current(), marks });
}
