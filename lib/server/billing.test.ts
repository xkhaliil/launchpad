import Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/stripe/webhook/route";
import { customerOfEvent, snapshotOf } from "./billing";

/* No network: Stripe objects are built by hand, signatures made locally. */

const subscription = (fields: Partial<Stripe.Subscription>) =>
  ({
    id: "sub_1",
    status: "active",
    cancel_at: null,
    ended_at: null,
    cancel_at_period_end: false,
    items: { data: [{ current_period_end: 1_800_000_000 }] },
    ...fields,
  }) as unknown as Stripe.Subscription;

const event = (type: string, object: object) =>
  ({ id: "evt_1", type, data: { object } }) as unknown as Stripe.Event;

describe("billing snapshot", () => {
  it("keeps an active subscription as Pro until its period ends", () => {
    expect(snapshotOf(subscription({}))).toEqual({
      plan: "pro",
      subscriptionId: "sub_1",
      subscriptionStatus: "active",
      currentPeriodEnd: new Date(1_800_000_000 * 1000),
      cancelAtPeriodEnd: false,
    });
  });

  it("marks a scheduled cancellation, ending on cancel_at", () => {
    const snapshot = snapshotOf(
      subscription({ cancel_at: 1_790_000_000, cancel_at_period_end: false }),
    );
    expect(snapshot.plan).toBe("pro");
    expect(snapshot.cancelAtPeriodEnd).toBe(true);
    expect(snapshot.currentPeriodEnd).toEqual(new Date(1_790_000_000 * 1000));
  });

  it("is Free with no subscription or a cancelled one", () => {
    expect(snapshotOf(null).plan).toBe("free");
    expect(snapshotOf(subscription({ status: "canceled" })).plan).toBe("free");
  });

  it("dates an ended subscription by when it ended, not the paid month", () => {
    const snapshot = snapshotOf(
      subscription({ status: "canceled", ended_at: 1_780_000_000 }),
    );
    expect(snapshot.currentPeriodEnd).toEqual(new Date(1_780_000_000 * 1000));
  });
});

describe("billing events", () => {
  it("finds the customer of billing events only", () => {
    expect(
      customerOfEvent(
        event("customer.subscription.updated", { customer: "cus_1" }),
      ),
    ).toBe("cus_1");
    expect(
      customerOfEvent(
        event("checkout.session.completed", { customer: { id: "cus_2" } }),
      ),
    ).toBe("cus_2");
    expect(
      customerOfEvent(event("product.created", { customer: "cus_3" })),
    ).toBeNull();
  });
});

describe("Stripe webhook route", () => {
  const secret = "whsec_test_launchpad";
  const saved = { ...process.env };
  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = "sk_test_not_used_for_network";
    process.env.STRIPE_WEBHOOK_SECRET = secret;
  });
  afterEach(() => {
    process.env = { ...saved };
  });

  const post = (body: string, signature?: string) =>
    POST(
      new Request("http://localhost/api/stripe/webhook", {
        method: "POST",
        body,
        headers: signature ? { "stripe-signature": signature } : {},
      }),
    );

  it("accepts a correctly signed event", async () => {
    const body = JSON.stringify({
      id: "evt_1",
      object: "event",
      type: "product.created",
      data: { object: { id: "prod_1", object: "product" } },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload: body,
      secret,
    });
    const response = await post(body, signature);
    expect(response.status).toBe(200);
  });

  it("refuses a missing or forged signature", async () => {
    const body = JSON.stringify({ id: "evt_1", type: "invoice.paid" });
    expect((await post(body)).status).toBe(400);
    const forged = Stripe.webhooks.generateTestHeaderString({
      payload: body,
      secret: "whsec_someone_else",
    });
    expect((await post(body, forged)).status).toBe(400);
  });

  it("says so when webhooks are not set up", async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    expect((await post("{}", "t=1,v1=x")).status).toBe(503);
  });
});
