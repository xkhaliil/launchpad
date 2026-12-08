import type { EmailOtpType } from "@supabase/supabase-js";
import {
  codeEmail,
  type Email,
  emailChangeEmail,
  type LinkKind,
  securityNoticeEmail,
  signInEmail,
} from "@/lib/email/templates";
import { appUrl } from "./send";

/*
 * Supabase Auth's "Send Email" hook: instead of sending its own plain
 * emails, Supabase hands each one to Launchpad, which sends it with
 * Resend in Launchpad's design. (Payload: supabase.com/docs/guides/auth/
 * auth-hooks/send-email-hook.)
 */

export type HookPayload = {
  user: { id: string; email: string; new_email?: string };
  email_data: {
    token: string;
    token_hash: string;
    redirect_to: string;
    email_action_type: string;
    site_url: string;
    token_new: string;
    token_hash_new: string;
    old_email?: string;
    provider?: string;
  };
};

export type OutgoingEmail = { to: string; email: Email; tag: string };

/** What verifyOtp() calls each kind of emailed link. */
const OTP_TYPE: Record<string, EmailOtpType> = {
  signup: "email",
  magiclink: "email",
  email: "email",
  invite: "invite",
  recovery: "recovery",
  email_change: "email_change",
};

/**
 * The link in the email: /auth/callback with the token, which the server
 * verifies (so it works on any device). It keeps where to go afterwards
 * from the redirect Supabase already checked against its allowed list.
 */
export function confirmLink(
  data: HookPayload["email_data"],
  tokenHash: string,
  type: EmailOtpType,
): string {
  let origin = appUrl();
  let next: string | null = null;
  try {
    const redirect = new URL(data.redirect_to);
    if (redirect.protocol === "https:" || redirect.protocol === "http:") {
      origin = redirect.origin;
      next =
        redirect.pathname === "/auth/callback"
          ? redirect.searchParams.get("next")
          : null;
    }
  } catch {
    // No usable redirect: this site's callback, then the dashboard.
  }
  const link = new URL("/auth/callback", origin);
  link.searchParams.set("token_hash", tokenHash);
  link.searchParams.set("type", type);
  if (next) link.searchParams.set("next", next);
  return link.toString();
}

const providerName = (id?: string) =>
  ({ github: "GitHub", google: "Google", email: "Email" })[id ?? ""] ??
  "A sign-in method";

/** Notices Supabase sends after a change, when they are switched on. */
const NOTICES: Record<
  string,
  (data: HookPayload["email_data"]) => { title: string; text: string }
> = {
  identity_linked_notification: (data) => ({
    title: `${providerName(data.provider)} can now sign you in`,
    text: `${providerName(data.provider)} was connected to your Launchpad account, so you can sign in with it.`,
  }),
  identity_unlinked_notification: (data) => ({
    title: `${providerName(data.provider)} was removed`,
    text: `${providerName(data.provider)} can no longer sign in to your Launchpad account.`,
  }),
  email_changed_notification: (data) => ({
    title: "Your sign-in email was changed",
    text: data.old_email
      ? `Your Launchpad account now signs in with this address instead of ${data.old_email}.`
      : "Your Launchpad account now signs in with this address.",
  }),
  password_changed_notification: () => ({
    title: "Your password was changed",
    text: "The password of your Launchpad account was just changed.",
  }),
  phone_changed_notification: () => ({
    title: "Your phone number was changed",
    text: "The phone number of your Launchpad account was just changed.",
  }),
  mfa_factor_enrolled_notification: () => ({
    title: "Two-step sign-in was turned on",
    text: "A new second step was added to how you sign in to Launchpad.",
  }),
  mfa_factor_unenrolled_notification: () => ({
    title: "Two-step sign-in was removed",
    text: "A second step was removed from how you sign in to Launchpad.",
  }),
};

/** The email(s) for one hook call. Empty for kinds Launchpad does not send. */
export function authEmails(payload: HookPayload): OutgoingEmail[] {
  const { user, email_data: data } = payload;
  const type = data.email_action_type;

  switch (type) {
    case "magiclink":
    case "email":
    case "signup":
    case "invite":
    case "recovery": {
      const kind: LinkKind =
        type === "signup" || type === "invite" || type === "recovery"
          ? type
          : "login";
      return [
        {
          to: user.email,
          email: signInEmail({
            link: confirmLink(data, data.token_hash, OTP_TYPE[type]),
            kind,
            email: user.email,
          }),
          tag: `auth-${type}`,
        },
      ];
    }

    case "email_change": {
      // Supabase keeps these names swapped for old clients: token_hash goes
      // to the new address, token_hash_new to the current one (only sent
      // with "secure email change" on).
      const newEmail = user.new_email ?? "";
      const out: OutgoingEmail[] = [];
      if (data.token_hash && newEmail) {
        out.push({
          to: newEmail,
          email: emailChangeEmail({
            link: confirmLink(data, data.token_hash, "email_change"),
            newEmail,
            to: "new",
          }),
          tag: "auth-email-change",
        });
      }
      if (data.token_hash_new) {
        out.push({
          to: user.email,
          email: emailChangeEmail({
            link: confirmLink(data, data.token_hash_new, "email_change"),
            newEmail,
            to: "current",
          }),
          tag: "auth-email-change",
        });
      }
      return out;
    }

    case "reauthentication":
      return [
        {
          to: user.email,
          email: codeEmail({ code: data.token }),
          tag: "auth-reauthentication",
        },
      ];

    default: {
      const notice = NOTICES[type];
      return notice
        ? [
            {
              to: user.email,
              email: securityNoticeEmail({ ...notice(data), appUrl: appUrl() }),
              tag: `auth-${type.replace(/_notification$/, "")}`,
            },
          ]
        : [];
    }
  }
}
