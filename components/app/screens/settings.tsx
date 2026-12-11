"use client";

import { Check, Download, ExternalLink, LogOut, Trash2 } from "lucide-react";
import Link from "next/link";
import posthog from "posthog-js";
import { type ReactNode, useEffect, useState } from "react";
import { deleteMyData } from "@/app/actions/account";
import { PLANS, PRO_PRICE } from "@/lib/core/plans";
import { manageBilling, refreshBilling } from "@/lib/state/billing";
import { notify } from "@/lib/state/notices";
import { ask } from "@/lib/state/questions";
import { reloadAppState, useAppState } from "@/lib/state/store";
import { signOutSafely } from "@/lib/supabase/sign-out";
import { ScreenMotion } from "../motion";
import { Badge, btn, listClass, PageHeader } from "../ui";
import { AiSettingsSection } from "../ai-settings";
import { SignInMethods } from "../sign-in-methods";
import { UpgradeButton } from "../upgrade";
import { ThemeChoices } from "../../theme-toggle";

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      data-motion="tile"
      data-motion-hide
      className="scroll-mt-24"
    >
      <h2
        id={`${id}-title`}
        className="mb-2 text-lg font-medium tracking-tight"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium">{children}</dd>
    </div>
  );
}

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/**
 * Back from Stripe (?billing=done|cancelled|updated): read the plan from
 * Stripe now rather than wait for the webhook, and say what happened.
 */
function useStripeReturn() {
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("billing");
    if (!result) return;
    params.delete("billing");
    const rest = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`,
    );
    if (result === "cancelled") {
      notify("Checkout closed. You were not charged.", "success");
      return;
    }
    const confirm = async () => {
      setConfirming(true);
      let slices = await refreshBilling();
      if (result === "done" && slices && slices.plan !== "pro") {
        // Stripe can take a moment to settle the first payment.
        await new Promise((resolve) => setTimeout(resolve, 2500));
        slices = (await refreshBilling()) ?? slices;
      }
      setConfirming(false);
      if (result !== "done" || !slices) return;
      notify(
        slices.plan === "pro"
          ? "You are on Pro. Thank you!"
          : "Stripe is still confirming your payment. Pro switches on as soon as it does.",
        "success",
      );
    };
    void confirm();
  }, []);
  return confirming;
}

function PlanSection() {
  const { plan, billing } = useAppState();
  const confirming = useStripeReturn();
  const [opening, setOpening] = useState(false);
  const pro = plan === "pro";

  const status = confirming
    ? "Confirming with Stripe…"
    : pro && billing.status === "past_due"
      ? "Your last payment failed. Update your card to keep Pro."
      : pro && billing.cancelAtPeriodEnd && billing.periodEnd
        ? `Pro ends on ${longDate(billing.periodEnd)}. You can renew it in billing.`
        : pro && billing.periodEnd
          ? `Renews on ${longDate(billing.periodEnd)} · ${PRO_PRICE.label}.`
          : !pro && billing.status === "canceled" && billing.periodEnd
            ? `Your Pro plan ended on ${longDate(billing.periodEnd)}.`
            : null;

  return (
    <>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {PLANS.map((item) => {
          const active = plan === item.id;
          return (
            <div
              key={item.id}
              aria-current={active ? "true" : undefined}
              className={`rounded-3xl p-5 ${
                active ? "bg-ink text-paper" : "bg-surface ring-1 ring-line"
              }`}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-lg font-medium">
                  {item.name}
                  {active ? (
                    <span className="ml-2 text-xs font-normal text-paper/60">
                      Your plan
                    </span>
                  ) : null}
                </span>
                <span className={active ? "text-paper/70" : "text-ink-muted"}>
                  {item.price}
                </span>
              </span>
              <ul className="mt-4 space-y-2 text-sm">
                {item.features.map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <Check
                      className={`mt-0.5 size-4 shrink-0 ${active ? "text-glow-1" : "text-accent"}`}
                      aria-hidden
                    />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {status ? (
        <p
          role="status"
          className={`mt-4 text-sm ${
            pro && billing.status === "past_due"
              ? "font-medium text-danger"
              : "text-ink-muted"
          }`}
        >
          {status}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {pro ? null : <UpgradeButton />}
        {billing.hasAccount ? (
          <button
            type="button"
            className={btn.secondary}
            disabled={opening || !billing.available}
            onClick={async () => {
              setOpening(true);
              if (!(await manageBilling())) setOpening(false);
            }}
          >
            <ExternalLink className="size-4" aria-hidden />
            {opening
              ? "Opening…"
              : pro
                ? "Manage billing"
                : "Invoices and card"}
          </button>
        ) : null}
      </div>
      <p className="mt-3 text-xs leading-5 text-ink-muted">
        {billing.available
          ? "Paid monthly through Stripe. Cancel any time: Pro stays on until the paid month ends."
          : "Payments are not set up on this server yet."}
      </p>
    </>
  );
}

export function SettingsScreen() {
  const state = useAppState();
  const [deleting, setDeleting] = useState(false);

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "launchpad-data.json";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <ScreenMotion id="settings" className="space-y-12">
      <PageHeader
        title="Settings"
        stat={state.plan === "pro" ? "Pro" : "Free"}
        statLabel="plan"
      />

      <div className="grid max-w-3xl grid-cols-1 gap-12">
        <Section id="account" title="Account">
          <dl className={listClass}>
            <Row label="Name">{state.profile.fullName}</Row>
            <Row label="Email">{state.profile.email}</Row>
            <Row label="GitHub repos">
              {state.github.connection ? (
                <Badge tone="success">{state.github.connection.login}</Badge>
              ) : (
                <Badge>Not connected</Badge>
              )}
            </Row>
          </dl>
          <p className="mt-3 text-xs leading-5 text-ink-muted">
            <Link href="/profile" className="underline underline-offset-2">
              Edit your details in Profile
            </Link>
            .
          </p>
          <button
            type="button"
            className={`${btn.secondary} mt-4`}
            onClick={signOutSafely}
          >
            <LogOut className="size-4" aria-hidden />
            Log out
          </button>
        </Section>

        <Section id="ai" title="AI for your drafts">
          <AiSettingsSection />
        </Section>

        <Section id="sign-in" title="Ways to sign in">
          <SignInMethods />
          <p className="mt-3 text-xs leading-5 text-ink-muted">
            Connect GitHub or Google to open the same account with them. This is
            only for signing in: your repositories connect on the GitHub screen.
          </p>
        </Section>

        <Section id="plan" title="Plan">
          <PlanSection />
        </Section>

        <Section id="appearance" title="Appearance">
          <ThemeChoices />
          <p className="mt-3 text-sm text-ink-muted">
            Kept on this device. The CV and website previews stay as they print
            and publish.
          </p>
        </Section>

        <Section id="data" title="Your data">
          <p className="text-sm text-ink-muted">
            Stored in Launchpad&apos;s database (EU) and private file storage.
            Download a copy, or delete all of it.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className={btn.secondary}
              onClick={exportData}
            >
              <Download className="size-4" aria-hidden />
              Export my data
            </button>
            <button
              type="button"
              className={`${btn.ghost} hover:text-danger`}
              disabled={deleting}
              onClick={async () => {
                if (!(await ask.deleteAllData(state.plan === "pro"))) return;
                setDeleting(true);
                const result = await deleteMyData();
                setDeleting(false);
                if (result.ok) {
                  posthog.capture("account_data_deleted");
                  notify("All your data was deleted.", "success");
                  reloadAppState();
                } else {
                  notify(result.error);
                }
              }}
            >
              <Trash2 className="size-4" aria-hidden />
              {deleting ? "Deleting…" : "Delete all my data"}
            </button>
          </div>
        </Section>
      </div>
    </ScreenMotion>
  );
}
