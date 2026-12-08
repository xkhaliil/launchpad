"use client";

import * as actions from "@/app/actions/billing";
import type { BillingResult } from "@/app/actions/billing";
import { notify } from "./notices";
import { leaveTo, toLogin } from "./navigate";
import { applyServerState, flushSaves } from "./store";

/*
 * Billing in the browser. Checkout and the portal are Stripe's pages: the
 * server makes a link and the browser goes there. Coming back, the plan is
 * read fresh from Stripe.
 */

async function call<T>(action: () => Promise<BillingResult<T>>) {
  try {
    const result = await action();
    if (result.ok) return result.value;
    notify(result.error);
    if (result.signedOut) toLogin();
  } catch {
    notify("Launchpad could not reach the server. Check your connection.");
  }
  return null;
}

/** Opens Stripe Checkout for Pro. False when it could not. */
export async function upgradeToPro(): Promise<boolean> {
  await flushSaves();
  const url = await call(() => actions.startCheckout());
  if (!url) return false;
  leaveTo(url);
  return true;
}

/** Opens Stripe's billing portal: card, invoices, cancel. */
export async function manageBilling(): Promise<boolean> {
  await flushSaves();
  const url = await call(() => actions.openBillingPortal());
  if (!url) return false;
  leaveTo(url);
  return true;
}

/** Reads the plan from Stripe now and shows it. */
export async function refreshBilling() {
  const slices = await call(() => actions.refreshBilling());
  if (slices) applyServerState(slices);
  return slices;
}
