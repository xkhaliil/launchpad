import { render } from "@react-email/render";
import { Webhook } from "standardwebhooks";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/auth/email/route";
import {
  codeEmail,
  proWelcomeEmail,
  signInEmail,
  welcomeEmail,
} from "@/lib/email/templates";
import { authEmails, type HookPayload } from "./auth-hook";

/* No network: Resend is a stubbed fetch; Supabase's signature is made here. */

const payload = (
  type: string,
  data: Partial<HookPayload["email_data"]> = {},
  user: Partial<HookPayload["user"]> = {},
): HookPayload => ({
  user: { id: "u1", email: "ada@example.com", ...user },
  email_data: {
    token: "123456",
    token_hash: "hash_current",
    redirect_to: "http://localhost:3000/auth/callback?next=%2Fjobs",
    email_action_type: type,
    site_url: "http://localhost:3000",
    token_new: "",
    token_hash_new: "",
    ...data,
  },
});

describe("email templates", () => {
  it("render to HTML and text with the link, and nothing undefined", async () => {
    const link = "https://launchpad.test/auth/callback?token_hash=x&type=email";
    for (const email of [
      signInEmail({ link, kind: "login", email: "ada@example.com" }),
      signInEmail({ link, kind: "signup", email: "ada@example.com" }),
      welcomeEmail({ name: "Ada Lovelace", appUrl: "https://launchpad.test" }),
      proWelcomeEmail({
        name: "Ada Lovelace",
        appUrl: "https://launchpad.test",
        renewsOn: "20 December 2026",
      }),
      codeEmail({ code: "482913" }),
    ]) {
      const html = await render(email.react);
      const text = await render(email.react, { plainText: true });
      expect(html).toMatch(/^<!DOCTYPE html/i);
      expect(html).not.toMatch(/undefined|\[object Object\]/);
      expect(text.length).toBeGreaterThan(80);
      expect(email.subject.length).toBeGreaterThan(5);
    }
    const signIn = await render(
      signInEmail({ link, kind: "login", email: "ada@example.com" }).react,
    );
    // The button and the written-out link both carry it.
    expect(signIn.split(link.replaceAll("&", "&amp;")).length - 1).toBe(3);
  });

  it("greets by first name and states the Pro price", async () => {
    const welcome = welcomeEmail({ name: "Ada Lovelace", appUrl: "x" });
    expect(welcome.subject).toBe("Welcome to Launchpad, Ada");
    const pro = await render(
      proWelcomeEmail({ name: "Ada", appUrl: "x", renewsOn: null }).react,
      { plainText: true },
    );
    expect(pro).toContain("€5 a month");
    expect(pro).not.toContain("Renews on");
  });
});

describe("Supabase's email hook", () => {
  it("links to this site's callback with the token, keeping where to go next", () => {
    const [email] = authEmails(payload("magiclink"));
    expect(email.to).toBe("ada@example.com");
    expect(email.tag).toBe("auth-magiclink");
    expect(email.email.subject).toBe("Your Launchpad sign-in link");
    const props = (email.email.react.props as { children: unknown[] }).children;
    expect(JSON.stringify(props)).toContain(
      "http://localhost:3000/auth/callback?token_hash=hash_current&type=email&next=%2Fjobs",
    );
  });

  it("sends a sign-up its own email", () => {
    const [email] = authEmails(payload("signup"));
    expect(email.email.subject).toContain("Confirm your email");
  });

  it("sends an email change to both addresses, each with its own token", () => {
    const emails = authEmails(
      payload(
        "email_change",
        { token_hash: "hash_for_new", token_hash_new: "hash_for_current" },
        { new_email: "new@example.com" },
      ),
    );
    expect(emails.map((item) => item.to)).toEqual([
      "new@example.com",
      "ada@example.com",
    ]);
    expect(JSON.stringify(emails[0].email.react.props)).toContain(
      "token_hash=hash_for_new",
    );
    expect(JSON.stringify(emails[1].email.react.props)).toContain(
      "token_hash=hash_for_current",
    );
  });

  it("sends codes and notices, and skips what it does not know", () => {
    expect(authEmails(payload("reauthentication"))[0].email.subject).toBe(
      "Your Launchpad code: 123456",
    );
    expect(
      authEmails(
        payload("identity_linked_notification", { provider: "github" }),
      )[0].email.subject,
    ).toBe("GitHub can now sign you in");
    expect(authEmails(payload("something_new"))).toEqual([]);
  });
});

describe("the hook route", () => {
  const secret = `v1,whsec_${Buffer.from("launchpad-test-secret-32-bytes!!").toString("base64")}`;
  const saved = { ...process.env };
  let sent: { headers: Headers; body: Record<string, unknown> }[] = [];

  beforeEach(() => {
    process.env.SUPABASE_EMAIL_HOOK_SECRET = secret;
    process.env.RESEND_API_KEY = "re_test";
    process.env.EMAIL_FROM = "Launchpad <hello@launchpad.test>";
    sent = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        sent.push({
          headers: new Headers(init.headers),
          body: JSON.parse(String(init.body)),
        });
        return Response.json({ id: "email_1" });
      }),
    );
  });
  afterEach(() => {
    process.env = { ...saved };
    vi.unstubAllGlobals();
  });

  const call = (body: string, signed = true) => {
    const id = "msg_1";
    const timestamp = new Date();
    const signature = new Webhook(secret.replace(/^v1,whsec_/, "")).sign(
      id,
      timestamp,
      body,
    );
    return POST(
      new Request("http://localhost/api/auth/email", {
        method: "POST",
        body,
        headers: signed
          ? {
              "webhook-id": id,
              "webhook-timestamp": String(
                Math.floor(timestamp.getTime() / 1000),
              ),
              "webhook-signature": signature,
            }
          : {},
      }),
    );
  };

  it("sends a signed request's email through Resend, once per call", async () => {
    const response = await call(JSON.stringify(payload("magiclink")));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({});
    expect(sent).toHaveLength(1);
    expect(sent[0].body).toMatchObject({
      from: "Launchpad <hello@launchpad.test>",
      to: "ada@example.com",
      subject: "Your Launchpad sign-in link",
    });
    expect(String(sent[0].body.html)).toContain("token_hash=hash_current");
    expect(String(sent[0].body.text)).toContain("Sign in to Launchpad");
    expect(sent[0].headers.get("idempotency-key")).toBe("supabase-msg_1-0");
  });

  it("refuses an unsigned call and sends nothing", async () => {
    const response = await call(JSON.stringify(payload("magiclink")), false);
    expect(response.status).toBe(401);
    expect(sent).toHaveLength(0);
  });

  it("says so when email is not set up", async () => {
    delete process.env.RESEND_API_KEY;
    const response = await call(JSON.stringify(payload("magiclink")));
    expect(response.status).toBe(503);
  });
});
