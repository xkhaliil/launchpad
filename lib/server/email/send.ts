import { render } from "@react-email/render";
import { Resend } from "resend";
import type { Email } from "@/lib/email/templates";

/*
 * Sending email with Resend. Every email goes out as HTML and plain text.
 * Without a domain verified in Resend, EMAIL_FROM can only be Resend's test
 * sender (onboarding@resend.dev), which delivers to the Resend account's
 * own address only.
 */

export class EmailNotSent extends Error {}

let client: Resend | null = null;

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function resend(): Resend {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) throw new EmailNotSent("RESEND_API_KEY is not set.");
  client ??= new Resend(key);
  return client;
}

/** Where links in emails point: this site. */
export function appUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
}

/** Renders and sends one email. Returns Resend's id. */
export async function sendEmail(
  to: string,
  email: Email,
  options: {
    /** The same key twice within 24 hours sends once (Resend). */
    idempotencyKey?: string;
    /** For Resend's dashboard: which kind of email this is. */
    tag: string;
  },
): Promise<string> {
  const [html, text] = await Promise.all([
    render(email.react),
    render(email.react, { plainText: true }),
  ]);
  const { data, error } = await resend().emails.send(
    {
      from:
        process.env.EMAIL_FROM?.trim() || "Launchpad <onboarding@resend.dev>",
      to,
      subject: email.subject,
      html,
      text,
      ...(process.env.EMAIL_REPLY_TO?.trim()
        ? { replyTo: process.env.EMAIL_REPLY_TO.trim() }
        : {}),
      tags: [{ name: "type", value: options.tag }],
    },
    options.idempotencyKey
      ? { idempotencyKey: options.idempotencyKey }
      : undefined,
  );
  if (error || !data) {
    throw new EmailNotSent(error?.message ?? "Resend sent no answer.");
  }
  return data.id;
}

/**
 * For emails that must not hold anything up (welcome, Pro): sends, and
 * only logs a failure.
 */
export async function sendQuietly(
  to: string,
  email: Email,
  options: { idempotencyKey?: string; tag: string },
) {
  if (!emailConfigured()) return;
  try {
    await sendEmail(to, email, options);
  } catch (error) {
    console.error(
      `Email "${options.tag}" was not sent:`,
      error instanceof Error ? error.message : error,
    );
  }
}
