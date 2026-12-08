import { render } from "@react-email/render";
import {
  codeEmail,
  type Email,
  emailChangeEmail,
  proWelcomeEmail,
  securityNoticeEmail,
  signInEmail,
  welcomeEmail,
} from "@/lib/email/templates";
import { appUrl } from "@/lib/server/email/send";

/**
 * Development only: every email with sample data, to look at the design.
 *   /api/dev/emails                 the list
 *   /api/dev/emails?name=…          one email (add &text=1 for plain text)
 *   /api/dev/emails?supabase=…      the HTML to paste into Supabase's email
 *                                   templates, when Supabase sends through
 *                                   Resend's SMTP (no hook needed on
 *                                   localhost)
 */

const link = () =>
  `${appUrl()}/auth/callback?token_hash=pkce_sample&type=email&next=%2Fdashboard`;

const SAMPLES: Record<string, () => Email> = {
  "sign-in": () =>
    signInEmail({ link: link(), kind: "login", email: "ada@example.com" }),
  "sign-up": () =>
    signInEmail({ link: link(), kind: "signup", email: "ada@example.com" }),
  "email-change": () =>
    emailChangeEmail({
      link: link(),
      newEmail: "ada.lovelace@example.com",
      to: "new",
    }),
  code: () => codeEmail({ code: "482913" }),
  notice: () =>
    securityNoticeEmail({
      title: "GitHub can now sign you in",
      text: "GitHub was connected to your Launchpad account, so you can sign in with it.",
      appUrl: appUrl(),
    }),
  welcome: () => welcomeEmail({ name: "Ada Lovelace", appUrl: appUrl() }),
  pro: () =>
    proWelcomeEmail({
      name: "Ada Lovelace",
      appUrl: appUrl(),
      renewsOn: "20 December 2026",
    }),
};

/**
 * The same designs with Supabase's template variables in place. The link
 * goes to /auth/callback with the token, which the server verifies, so it
 * works on any device (Supabase's default link only works in the browser
 * that asked for it).
 */
const supabaseLink = (type: string) =>
  `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=${type}`;

const SUPABASE: Record<string, { template: string; make: () => Email }> = {
  "confirm-signup": {
    template: "Confirm signup",
    make: () =>
      signInEmail({
        link: supabaseLink("email"),
        kind: "signup",
        email: "{{ .Email }}",
      }),
  },
  "magic-link": {
    template: "Magic link",
    make: () =>
      signInEmail({
        link: supabaseLink("email"),
        kind: "login",
        email: "{{ .Email }}",
      }),
  },
  invite: {
    template: "Invite user",
    make: () =>
      signInEmail({
        link: supabaseLink("invite"),
        kind: "invite",
        email: "{{ .Email }}",
      }),
  },
  "change-email": {
    template: "Change email address",
    make: () =>
      emailChangeEmail({
        link: supabaseLink("email_change"),
        newEmail: "{{ .NewEmail }}",
        to: "new",
      }),
  },
  "reset-password": {
    template: "Reset password",
    make: () =>
      signInEmail({
        link: supabaseLink("recovery"),
        kind: "recovery",
        email: "{{ .Email }}",
      }),
  },
  reauthentication: {
    template: "Reauthentication",
    make: () => ({
      ...codeEmail({ code: "{{ .Token }}" }),
      subject: "Your Launchpad code",
    }),
  },
};

const page = (body: string) =>
  new Response(
    `<!doctype html><meta charset="utf-8"><title>Launchpad emails</title><body style="font-family:system-ui;padding:32px;line-height:1.9;max-width:760px">${body}</body>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );

export async function GET(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not found", { status: 404 });
  }
  const params = new URL(request.url).searchParams;

  const forSupabase = SUPABASE[params.get("supabase") ?? ""];
  if (forSupabase) {
    // Plain text, to select all and paste into the template's "Source".
    return new Response(await render(forSupabase.make().react), {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const sample = SAMPLES[params.get("name") ?? ""];
  if (sample) {
    const email = sample();
    if (params.get("text")) {
      return new Response(await render(email.react, { plainText: true }), {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
    return new Response(await render(email.react), {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const previews = Object.entries(SAMPLES)
    .map(
      ([key, make]) =>
        `<li><a href="?name=${key}">${make().subject}</a> · <a href="?name=${key}&text=1">text</a></li>`,
    )
    .join("");
  const templates = Object.entries(SUPABASE)
    .map(
      ([key, { template, make }]) =>
        `<tr><td><b>${template}</b></td><td>${make().subject}</td><td><a href="?supabase=${key}">HTML to paste</a></td></tr>`,
    )
    .join("");
  return page(
    `<h1>Launchpad emails</h1><ul>${previews}</ul>
<h2>Supabase email templates</h2>
<p>For Supabase → Authentication → Emails → Templates, when Supabase sends through Resend's SMTP. For each one: copy the subject, open the HTML, select all, and paste it as the template's message body.</p>
<table cellpadding="6" style="border-collapse:collapse"><tr><th align="left">Template</th><th align="left">Subject</th><th></th></tr>${templates}</table>`,
  );
}
