"use server";

import { headers } from "next/headers";
import { appUrl } from "@/lib/app-url";
import { NotSignedIn, requireUser, type SessionUser } from "@/lib/server/auth";
import {
  checkoutUrl,
  explainBilling,
  portalUrl,
  syncUser,
} from "@/lib/server/billing";
import { loadState } from "@/lib/server/state";
import type { AppState } from "@/lib/state/types";

/*
 * Billing's server actions. Checkout and the portal are Stripe pages: these
 * return their URL and the browser goes there.
 */

export type BillingResult<T> =
  { ok: true; value: T } | { ok: false; error: string; signedOut?: boolean };

export type BillingSlices = Pick<AppState, "plan" | "billing">;

/** Where Stripe sends the student back to: this same site. */
async function origin(): Promise<string> {
  // Next checks that a server action's Origin matches the host.
  const sent = (await headers()).get("origin");
  return sent ? sent.replace(/\/$/, "") : appUrl();
}

async function run<T>(
  work: (user: SessionUser) => Promise<T>,
): Promise<BillingResult<T>> {
  try {
    return { ok: true, value: await work(await requireUser()) };
  } catch (error) {
    if (error instanceof NotSignedIn) {
      return { ok: false, error: "You are signed out.", signedOut: true };
    }
    console.error("Billing action failed", error);
    return { ok: false, error: explainBilling(error) };
  }
}

export async function startCheckout(): Promise<BillingResult<string>> {
  return run(async (user) => checkoutUrl(user, await origin()));
}

export async function openBillingPortal(): Promise<BillingResult<string>> {
  return run(async (user) => portalUrl(user, await origin()));
}

/** Reads the subscription from Stripe now (back from checkout or portal). */
export async function refreshBilling(): Promise<BillingResult<BillingSlices>> {
  return run(async (user) => {
    await syncUser(user);
    const { plan, billing } = await loadState(user);
    return { plan, billing };
  });
}
