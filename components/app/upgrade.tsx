"use client";

import { Sparkles } from "lucide-react";
import posthog from "posthog-js";
import { useState } from "react";
import { PRO_PRICE } from "@/lib/core/plans";
import { upgradeToPro } from "@/lib/state/billing";
import { useAppState } from "@/lib/state/store";
import { btn } from "./ui";

/** Opens Stripe Checkout for Pro. */
export function UpgradeButton({
  className = btn.accent,
  label = `Upgrade to Pro · ${PRO_PRICE.label}`,
}: {
  className?: string;
  label?: string;
}) {
  const { billing } = useAppState();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy || !billing.available}
      title={
        billing.available ? undefined : "Payments are not set up here yet."
      }
      onClick={async () => {
        setBusy(true);
        posthog.capture("checkout_started");
        // On success the page leaves for Stripe, so busy stays on.
        if (!(await upgradeToPro())) setBusy(false);
      }}
    >
      <Sparkles className="size-4" aria-hidden />
      {busy ? "Opening checkout…" : label}
    </button>
  );
}

/** Where a Free limit stops something: what Pro adds, and the way there. */
export function ProNote({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-ink/20 px-6 py-8 text-center">
      <p className="font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-pretty text-ink-muted">
        {children}
      </p>
      <UpgradeButton className={`${btn.accent} mt-5`} />
    </div>
  );
}
