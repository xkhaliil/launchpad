"use client";

import posthog from "posthog-js";
import { createClient } from "./client";
import { leaveTo } from "@/lib/state/navigate";
import { ask } from "@/lib/state/questions";
import { flushSaves, hasUnsavedChanges } from "@/lib/state/store";

/** Signs out and leaves the app with a full page load, so nothing lingers. */
export async function signOut() {
  posthog.reset();
  await createClient().auth.signOut();
  leaveTo("/");
}

/**
 * Saves what is waiting first. When something still could not be saved
 * (offline, say), asks before signing out loses it.
 */
export async function signOutSafely() {
  await flushSaves();
  if (hasUnsavedChanges() && !(await ask.signOutUnsaved())) return;
  await signOut();
}
