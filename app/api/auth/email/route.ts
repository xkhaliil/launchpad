import { Webhook } from "standardwebhooks";
import { authEmails, type HookPayload } from "@/lib/server/email/auth-hook";
import { emailConfigured, sendEmail } from "@/lib/server/email/send";

/**
 * Supabase Auth's "Send Email" hook (Supabase → Authentication → Hooks).
 * Supabase signs each call (Standard Webhooks); Launchpad renders the
 * email and sends it with Resend. A non-200 answer makes Supabase report
 * the failure to the student instead of pretending the email went out.
 */

const failure = (status: number, message: string) =>
  Response.json({ error: { http_code: status, message } }, { status });

export async function POST(request: Request) {
  const secret = process.env.SUPABASE_EMAIL_HOOK_SECRET?.trim();
  if (!secret || !emailConfigured()) {
    return failure(503, "Email sending is not set up on this server.");
  }

  const body = await request.text();
  let payload: HookPayload;
  try {
    payload = new Webhook(secret.replace(/^v1,whsec_/, "")).verify(
      body,
      Object.fromEntries(request.headers),
    ) as HookPayload;
  } catch {
    return failure(401, "Invalid signature.");
  }

  // Supabase can call again for the same email: one send per call id.
  const callId = request.headers.get("webhook-id") ?? crypto.randomUUID();
  try {
    const emails = authEmails(payload);
    for (const [index, item] of emails.entries()) {
      await sendEmail(item.to, item.email, {
        tag: item.tag,
        idempotencyKey: `supabase-${callId}-${index}`,
      });
    }
  } catch (error) {
    console.error(
      "Auth email not sent:",
      error instanceof Error ? error.message : error,
    );
    return failure(500, "The email could not be sent. Try again in a minute.");
  }
  return Response.json({});
}
