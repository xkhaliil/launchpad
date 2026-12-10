import posthog from "posthog-js";

const projectToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST;

/** The visitor's analytics choice (lib/consent.ts keeps it). */
function granted(): boolean {
  try {
    return window.localStorage.getItem("launchpad-consent") === "granted";
  } catch {
    return false;
  }
}

if (projectToken && posthogHost) {
  const yes = granted();
  posthog.init(projectToken, {
    api_host: posthogHost,
    defaults: "2026-08-30",
    debug: process.env.NODE_ENV === "development",
    // Off until the visitor says yes (components/consent-banner.tsx):
    // nothing stored, nothing sent, nothing even downloaded from PostHog
    // (error reports, surveys and recordings load their own scripts).
    capture_exceptions: yes,
    opt_out_capturing_by_default: true,
    opt_out_persistence_by_default: true,
    disable_surveys: !yes,
    disable_session_recording: !yes,
    advanced_disable_flags: !yes,
  });
  if (yes) posthog.opt_in_capturing();
} else if (process.env.NODE_ENV !== "production") {
  const missingVariable = projectToken
    ? "NEXT_PUBLIC_POSTHOG_HOST"
    : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";

  throw new Error(
    `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`,
  );
}
