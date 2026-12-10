"use client";

import posthog from "posthog-js";
import { useSyncExternalStore } from "react";

/*
 * The visitor's choice about analytics (PostHog). Until they say yes,
 * PostHog stores nothing and sends nothing: no cookies, no surveys, no
 * recordings (instrumentation-client.ts starts it that way). The choice
 * is kept in this browser; "Cookie settings" in the footer and Settings
 * reopens the question.
 */

export type Consent = "granted" | "denied";

const KEY = "launchpad-consent";
const listeners = new Set<() => void>();
let asking = false;

export function readConsent(): Consent | null {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function emit() {
  for (const listener of listeners) listener();
}

/** PostHog follows the choice. */
function apply(choice: Consent) {
  if (!posthog.__loaded) return;
  if (choice === "granted") {
    posthog.opt_in_capturing();
    posthog.set_config({
      capture_exceptions: true,
      disable_surveys: false,
      disable_session_recording: false,
      advanced_disable_flags: false,
    });
  } else {
    posthog.opt_out_capturing();
    posthog.set_config({
      capture_exceptions: false,
      disable_surveys: true,
      disable_session_recording: true,
      advanced_disable_flags: true,
    });
    // Whatever was stored after an earlier yes goes too.
    posthog.reset();
  }
}

export function setConsent(choice: Consent) {
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {
    // Private mode: the choice holds for this visit.
  }
  apply(choice);
  asking = false;
  emit();
}

/** Asks again (the footer's and Settings' "Cookie settings"). */
export function askConsent() {
  asking = true;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether the question shows: no choice yet, or asked again. */
export function useConsentQuestion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => asking || readConsent() === null,
    // Never on the server: the choice lives in the browser.
    () => false,
  );
}

export function useConsent(): Consent | null {
  return useSyncExternalStore(subscribe, readConsent, () => null);
}
