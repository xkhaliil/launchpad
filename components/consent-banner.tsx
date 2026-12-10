"use client";

import { Cookie } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { askConsent, setConsent, useConsentQuestion } from "@/lib/consent";

/**
 * Asks once whether analytics may run (lib/consent.ts). Small, in a
 * corner, never in the way: the site works the same either way.
 */
export function ConsentBanner() {
  const id = useId();
  const show = useConsentQuestion();
  if (!show) return null;
  return (
    <section
      role="dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      className="fixed inset-x-4 bottom-4 z-[80] rounded-3xl bg-surface p-5 text-ink shadow-float ring-1 ring-line transition-[opacity,translate] duration-300 sm:right-auto sm:left-6 sm:max-w-sm starting:translate-y-3 starting:opacity-0 print:hidden"
    >
      <h2
        id={`${id}-title`}
        className="flex items-center gap-2 text-[15px] font-medium"
      >
        <Cookie aria-hidden className="size-4 text-accent" />
        Analytics cookies
      </h2>
      <p id={`${id}-text`} className="mt-1.5 text-sm leading-6 text-ink-muted">
        May Launchpad count visits and clicks to see what to improve? Nothing is
        tracked unless you say yes, and you can change this at any time.{" "}
        <Link
          href="/privacy#cookies"
          className="text-ink underline underline-offset-2"
        >
          Privacy policy
        </Link>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setConsent("denied")}
          className="h-10 rounded-full border border-ink/15 bg-surface px-4 text-sm font-medium transition-colors hover:border-ink/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          No, thanks
        </button>
        <button
          type="button"
          onClick={() => setConsent("granted")}
          className="h-10 rounded-full bg-ink px-4 text-sm font-medium text-paper transition-colors hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Allow
        </button>
      </div>
    </section>
  );
}

/** "Cookie settings": asks again, to change the answer. */
export function CookieSettingsButton({
  className = "",
}: {
  className?: string;
}) {
  return (
    <button type="button" onClick={askConsent} className={className}>
      Cookie settings
    </button>
  );
}
