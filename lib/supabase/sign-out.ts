"use client";

import posthog from "posthog-js";
import { createClient } from "./client";
import { leaveTo } from "@/lib/state/navigate";
import { ask } from "@/lib/state/questions";
import { flushSaves, hasUnsavedChanges } from "@/lib/state/store";

/**
 * Logs out and leaves with a full page load, so nothing lingers. The server
 * clears the session (app/auth/sign-out/route.ts); only when it cannot be
 * reached does the browser end the session itself.
 */
export async function signOut() {
  posthog.reset();
  const done = await fetch("/auth/sign-out", { method: "POST" })
    .then((response) => response.ok)
    .catch(() => false);
  if (!done) {
    await createClient()
      .auth.signOut({ scope: "local" })
      .catch(() => {});
  }
  leaveTo("/");
}

/**
 * Saves what is waiting first. When something still could not be saved
 * (offline, say), asks before logging out loses it.
 */
export async function signOutSafely() {
  await flushSaves();
  if (hasUnsavedChanges() && !(await ask.signOutUnsaved())) return;
  await signOut();
}
