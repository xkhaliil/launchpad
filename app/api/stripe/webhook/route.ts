import { SeverityNumber } from "@opentelemetry/api-logs";
import { after } from "next/server";
import type Stripe from "stripe";
import {
  billingConfigured,
  customerOfEvent,
  stripe,
  syncCustomer,
} from "@/lib/server/billing";
import { flushPostHogLogs, posthogLogger } from "@/lib/server/posthog-logs";

function flushPostHogLogsAfterResponse() {
  try {
    after(async () => {
      await flushPostHogLogs();
    });
  } catch {
    // Outside a request (tests): flush now instead of after the response.
    void flushPostHogLogs().catch(() => {});
  }
}

/**
 * Stripe calls this when a subscription changes: paid, renewed, failed,
 * cancelled. The signature proves the call comes from Stripe; then the
 * customer's subscription is read fresh from Stripe and stored.
 *
 * Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret || !billingConfigured()) {
    return new Response("Stripe webhooks are not set up.", { status: 503 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return new Response("Missing Stripe signature.", { status: 400 });
  }

  let event: Stripe.Event;
  try {
    // The raw body: any change to it would break the signature.
    event = await stripe().webhooks.constructEventAsync(
      await request.text(),
      signature,
      secret,
    );
  } catch {
    return new Response("Invalid Stripe signature.", { status: 400 });
  }

  posthogLogger?.emit({
    body: "stripe_webhook_verified",
    severityNumber: SeverityNumber.INFO,
    attributes: { stripe_event_type: event.type },
  });

  const customer = customerOfEvent(event);
  if (customer) {
    try {
      await syncCustomer(customer);
    } catch (error) {
      posthogLogger?.emit({
        body: "stripe_webhook_sync_failed",
        severityNumber: SeverityNumber.ERROR,
        attributes: { stripe_event_type: event.type },
      });
      flushPostHogLogsAfterResponse();
      console.error("Stripe webhook: sync failed", event.type, error);
      // A 500 makes Stripe send it again later.
      return new Response("Could not update the subscription.", {
        status: 500,
      });
    }
  }

  posthogLogger?.emit({
    body: "stripe_webhook_processed",
    severityNumber: SeverityNumber.INFO,
    attributes: {
      stripe_event_type: event.type,
      has_customer: Boolean(customer),
    },
  });
  flushPostHogLogsAfterResponse();
  return Response.json({ received: true });
}
