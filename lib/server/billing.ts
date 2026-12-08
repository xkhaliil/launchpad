import Stripe from "stripe";
import { planForStatus, PRO_PRICE } from "@/lib/core/plans";
import type { SessionUser } from "./auth";
import { db } from "./db";
import { notYetPro, sendProWelcome } from "./email/lifecycle";
import { ensureUser } from "./state";
import STRIPE_EVENTS from "./stripe-events.json";

/*
 * Payments with Stripe (plan.md, section 9). Stripe is the source of truth:
 * checkout and the customer portal run on Stripe's own pages, and
 * syncCustomer copies the subscription into the database after checkout
 * and on every webhook. The browser can never set the plan itself.
 */

/** A problem the student can act on, in words they understand. */
export class BillingProblem extends Error {}

const PRICE_LOOKUP_KEY = "launchpad_pro_monthly";
const TAG = { app: "launchpad" };

let client: Stripe | null = null;

export function billingConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new BillingProblem("Payments are not set up on this server yet.");
  }
  if (key.startsWith("pk_")) {
    throw new BillingProblem(
      "STRIPE_SECRET_KEY holds the publishable key (pk_…). It needs the secret key (sk_…).",
    );
  }
  client ??= new Stripe(key, {
    maxNetworkRetries: 2,
    appInfo: { name: "Launchpad" },
  });
  return client;
}

/* ---------------------------------------------------------------- price --- */

let pricePromise: Promise<string> | null = null;

/**
 * The Stripe price for Pro, found by its lookup key. When PRO_PRICE changed
 * (or the price does not exist yet) a new one is made and takes the key.
 */
function proPriceId(): Promise<string> {
  pricePromise ??= findOrCreatePrice().catch((error) => {
    pricePromise = null;
    throw error;
  });
  return pricePromise;
}

async function findOrCreatePrice(): Promise<string> {
  const { data } = await stripe().prices.list({
    lookup_keys: [PRICE_LOOKUP_KEY],
    active: true,
    limit: 1,
  });
  const found = data[0];
  if (
    found &&
    found.unit_amount === PRO_PRICE.amount &&
    found.currency === PRO_PRICE.currency &&
    found.recurring?.interval === PRO_PRICE.interval
  ) {
    return found.id;
  }

  const variant = `${PRO_PRICE.amount}-${PRO_PRICE.currency}-${PRO_PRICE.interval}`;
  const product = found
    ? typeof found.product === "string"
      ? found.product
      : found.product.id
    : (
        await stripe().products.create(
          { name: "Launchpad Pro", metadata: TAG },
          { idempotencyKey: "launchpad-pro-product" },
        )
      ).id;
  const price = await stripe().prices.create(
    {
      product,
      currency: PRO_PRICE.currency,
      unit_amount: PRO_PRICE.amount,
      recurring: { interval: PRO_PRICE.interval },
      lookup_key: PRICE_LOOKUP_KEY,
      transfer_lookup_key: true,
      metadata: TAG,
    },
    { idempotencyKey: `launchpad-pro-price-${variant}` },
  );
  return price.id;
}

/* ------------------------------------------------------------- customer --- */

async function storedCustomer(userId: string) {
  const row = await db().user.findUnique({
    where: { id: userId },
    select: { stripeCustomerId: true, email: true },
  });
  return row;
}

/** The student's Stripe customer, made on their first checkout. */
async function customerFor(user: SessionUser): Promise<string> {
  await ensureUser(user);
  const row = await storedCustomer(user.id);
  if (row?.stripeCustomerId) {
    // Still there? (Not when the keys changed from test to live mode.)
    const existing = await stripe()
      .customers.retrieve(row.stripeCustomerId)
      .catch((error: unknown) => {
        if (
          error instanceof Stripe.errors.StripeInvalidRequestError &&
          error.code === "resource_missing"
        ) {
          return null;
        }
        throw error;
      });
    if (existing && !existing.deleted) return existing.id;
  }

  const customer = await stripe().customers.create(
    {
      email: user.email || row?.email || undefined,
      metadata: { ...TAG, userId: user.id },
    },
    {
      idempotencyKey: `launchpad-customer-${user.id}-${row?.stripeCustomerId ?? "new"}`,
    },
  );
  await db().user.update({
    where: { id: user.id },
    data: { stripeCustomerId: customer.id },
  });
  return customer.id;
}

/* ----------------------------------------------------------------- sync --- */

export type BillingSnapshot = {
  plan: "free" | "pro";
  subscriptionId: string | null;
  subscriptionStatus: string | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
};

/** One subscription → what the database keeps. */
export function snapshotOf(
  subscription: Stripe.Subscription | null,
): BillingSnapshot {
  if (!subscription) {
    return {
      plan: "free",
      subscriptionId: null,
      subscriptionStatus: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    };
  }
  // When Pro ended, ends (cancel_at, set by the portal) or renews (the
  // period lives on the item).
  const periodEnd =
    subscription.ended_at ??
    subscription.cancel_at ??
    subscription.items.data[0]?.current_period_end;
  return {
    plan: planForStatus(subscription.status),
    subscriptionId: subscription.id,
    subscriptionStatus: subscription.status,
    currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
    cancelAtPeriodEnd:
      subscription.cancel_at_period_end || subscription.cancel_at !== null,
  };
}

/**
 * Reads the customer's subscriptions from Stripe and stores the one that
 * matters: one that still gives Pro, otherwise the latest. Safe to run any
 * number of times, in any order, so webhooks need no bookkeeping.
 */
export async function syncCustomer(customerId: string) {
  const { data } = await stripe().subscriptions.list({
    customer: customerId,
    status: "all",
    limit: 10,
  });
  const current =
    data.find((item) => planForStatus(item.status) === "pro") ??
    data[0] ??
    null;
  const snapshot = snapshotOf(current);
  // Who is about to become Pro, for the thank-you email.
  const starting = snapshot.plan === "pro" ? await notYetPro(customerId) : [];
  const { count } = await db().user.updateMany({
    where: { stripeCustomerId: customerId },
    data: snapshot,
  });
  if (starting.length > 0) {
    sendProWelcome(
      starting,
      snapshot.subscriptionId,
      snapshot.cancelAtPeriodEnd ? null : snapshot.currentPeriodEnd,
    );
  }
  return { snapshot, known: count > 0 };
}

/** After checkout or the portal: the signed-in student's own billing. */
export async function syncUser(user: SessionUser) {
  const row = await storedCustomer(user.id);
  if (!row?.stripeCustomerId || !billingConfigured()) return;
  await syncCustomer(row.stripeCustomerId);
}

/* --------------------------------------------------------- stripe pages --- */

/** A Stripe Checkout page for Pro. Returns its URL. */
export async function checkoutUrl(user: SessionUser, origin: string) {
  const customer = await customerFor(user);
  // Already paying (perhaps a webhook has not arrived yet)? No second plan.
  const { snapshot } = await syncCustomer(customer);
  if (snapshot.plan === "pro") {
    throw new BillingProblem("You are already on Pro.");
  }

  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: user.id,
    line_items: [{ price: await proPriceId(), quantity: 1 }],
    allow_promotion_codes: true,
    subscription_data: { metadata: { ...TAG, userId: user.id } },
    success_url: `${origin}/settings?billing=done`,
    cancel_url: `${origin}/settings?billing=cancelled`,
  });
  if (!session.url) throw new BillingProblem("Stripe did not open checkout.");
  return session.url;
}

let portalPromise: Promise<string | undefined> | null = null;

/**
 * Stripe needs portal settings before it opens the portal. When none were
 * saved in the Stripe dashboard, Launchpad makes its own once.
 */
function portalConfiguration(): Promise<string | undefined> {
  portalPromise ??= (async () => {
    const portal = stripe().billingPortal.configurations;
    const defaults = await portal.list({ is_default: true, limit: 1 });
    if (defaults.data[0]?.active) return undefined;
    const all = await portal.list({ active: true, limit: 100 });
    const ours = all.data.find((item) => item.metadata?.app === TAG.app);
    if (ours) return ours.id;
    const created = await portal.create({
      business_profile: { headline: "Launchpad: manage your Pro plan" },
      features: {
        customer_update: {
          enabled: true,
          allowed_updates: ["email", "address"],
        },
        invoice_history: { enabled: true },
        payment_method_update: { enabled: true },
        subscription_cancel: { enabled: true, mode: "at_period_end" },
      },
      metadata: TAG,
    });
    return created.id;
  })().catch((error) => {
    portalPromise = null;
    throw error;
  });
  return portalPromise;
}

/** Stripe's customer portal: card, invoices, cancel. Returns its URL. */
export async function portalUrl(user: SessionUser, origin: string) {
  const row = await storedCustomer(user.id);
  if (!row?.stripeCustomerId) {
    throw new BillingProblem("There is no billing account yet.");
  }
  const configuration = await portalConfiguration();
  const session = await stripe().billingPortal.sessions.create({
    customer: row.stripeCustomerId,
    return_url: `${origin}/settings?billing=updated`,
    ...(configuration ? { configuration } : {}),
  });
  return session.url;
}

/* ------------------------------------------------------------- webhooks --- */

/**
 * Events that can change what a student pays for. The same list is used by
 * `npm run stripe:listen` and goes on the webhook endpoint in Stripe.
 */
const BILLING_EVENTS = new Set<string>(STRIPE_EVENTS);

/** The customer an event is about, when it is a billing event. */
export function customerOfEvent(event: Stripe.Event): string | null {
  if (!BILLING_EVENTS.has(event.type)) return null;
  const { customer } = event.data.object as {
    customer?: string | { id: string } | null;
  };
  if (!customer) return null;
  return typeof customer === "string" ? customer : customer.id;
}

/** Explains a failure without leaking Stripe's internals in production. */
export function explainBilling(error: unknown): string {
  if (error instanceof BillingProblem) return error.message;
  if (error instanceof Stripe.errors.StripeError) {
    if (error.type === "StripeAuthenticationError") {
      return "Stripe refused the secret key. Check STRIPE_SECRET_KEY.";
    }
    return process.env.NODE_ENV === "development"
      ? `Stripe: ${error.message}`
      : "Stripe could not be reached. Try again in a minute.";
  }
  return "Something went wrong with billing. Try again in a minute.";
}
