"use client";

import { useSyncExternalStore } from "react";
import { withoutBlankEntries } from "@/lib/core/entries";
import { saveAppState } from "@/app/actions/state";
import type { Profile } from "@/lib/core/types";
import { emptyState } from "./empty";
import { notify } from "./notices";
import {
  type AppState,
  SAVABLE,
  type SavableKey,
  type StatePatch,
} from "./types";

/*
 * The signed-in student's data in the browser. It is loaded once from the
 * server (/api/state), changed at once by the screens, and saved to the
 * database a moment later (saveAppState), one save at a time. Screens read
 * it with useAppState() and change it with updateAppState().
 */

export type SyncStatus = {
  phase: "loading" | "ready" | "error" | "signed-out";
  saving: boolean;
  /** The last save problem, shown until the next save works. */
  error: string | null;
};

const EMPTY = emptyState();
const SERVER_STATUS: SyncStatus = {
  phase: "loading",
  saving: false,
  error: null,
};

let state: AppState = EMPTY;
let status: SyncStatus = SERVER_STATUS;
let loadStarted = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function setStatus(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch };
  emit();
}

async function load() {
  loadStarted = true;
  try {
    const response = await fetch("/api/state", { cache: "no-store" });
    if (response.status === 401) {
      setStatus({ phase: "signed-out" });
      return;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state = (await response.json()) as AppState;
    setStatus({ phase: "ready", error: null });
  } catch {
    loadStarted = false;
    setStatus({
      phase: "error",
      error:
        "Your data could not be loaded. Check your connection and try again.",
    });
  }
}

/** Loads everything again from the server (after deleting data, say). */
export function reloadAppState() {
  pending.clear();
  state = EMPTY;
  setStatus({ phase: "loading", error: null });
  void load();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!loadStarted && typeof window !== "undefined") void load();
  return () => {
    listeners.delete(listener);
  };
}

/* -------------------------------------------------------------- saving --- */

const pending = new Set<SavableKey>();
let timer: ReturnType<typeof setTimeout> | null = null;
let inFlight: Promise<void> | null = null;

function schedule(delay = 700) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void flushSaves(), delay);
}

/** Saves what is waiting now, instead of after the short delay. */
export async function flushSaves(): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  // One save at a time, in order.
  while (inFlight) await inFlight;
  if (pending.size === 0) {
    if (status.saving) setStatus({ saving: false });
    return;
  }

  const keys = [...pending];
  pending.clear();
  const patch = Object.fromEntries(
    // Blank entries stay on screen only until something is typed in them.
    keys.map((key) => [
      key,
      key === "profile" ? withoutBlankEntries(state.profile) : state[key],
    ]),
  ) as StatePatch;
  setStatus({ saving: true });

  inFlight = (async () => {
    const result = await saveAppState(patch).catch(() => ({
      ok: false as const,
      error:
        "Saving failed. Check your connection; your changes are kept here.",
      signedOut: false,
      retry: true,
    }));
    if (result.ok) {
      state = { ...state, history: result.history };
      // Still saving if more changes came in meanwhile.
      setStatus({ saving: pending.size > 0, error: null });
      return;
    }
    if (result.signedOut) {
      setStatus({ saving: false, phase: "signed-out" });
      return;
    }
    // Keep the changes; try again after the next edit, or soon if it was
    // a passing problem.
    for (const key of keys) pending.add(key);
    setStatus({ saving: false, error: result.error });
    notify(result.error);
    if (result.retry) schedule(5000);
  })();
  await inFlight;
  inFlight = null;
}

export function hasUnsavedChanges() {
  return pending.size > 0 || inFlight !== null;
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (event) => {
    if (hasUnsavedChanges()) event.preventDefault();
  });
}

/* --------------------------------------------------------------- reads --- */

export function getAppState(): AppState {
  return state;
}

export function useAppState(): AppState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    subscribe,
    () => status,
    () => SERVER_STATUS,
  );
}

/* -------------------------------------------------------------- writes --- */

/** Changes the state now and saves the changed slices shortly after. */
export function updateAppState(change: (draft: AppState) => AppState) {
  const before = state;
  state = change(state);
  for (const key of SAVABLE) {
    if (state[key] !== before[key]) pending.add(key);
  }
  emit();
  if (pending.size > 0) {
    schedule();
    // "Saving…" from the first change until the database has it.
    if (!status.saving) setStatus({ saving: true });
  }
}

export function updateProfile(change: (profile: Profile) => Profile) {
  updateAppState((draft) => ({ ...draft, profile: change(draft.profile) }));
}

/** Puts in slices the server has already saved (GitHub, documents…). */
export function applyServerState(patch: Partial<AppState>) {
  state = { ...state, ...patch };
  emit();
}

/** A new id for a list item; the database keeps it. */
export function newId(): string {
  return crypto.randomUUID();
}
