"use client";

/**
 * A full page load instead of a client-side navigation, on purpose: used
 * when signing out or when the session is gone, so the previous person's
 * data cannot stay in the page's memory.
 */
export function leaveTo(path: string) {
  window.location.assign(path);
}

/** To log in, coming back to `next` afterwards. */
export function toLogin(next?: string) {
  leaveTo(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
}
