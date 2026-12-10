"use server";

import { createHmac } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AdminEventKind } from "@/generated/prisma/client";
import { verifyPassword } from "@/lib/server/admin/password";
import {
  ADMIN_COOKIE,
  type AdminConfig,
  adminConfig,
  readSession,
  sameText,
  SESSION_HOURS,
  sessionCookie,
  signSession,
} from "@/lib/server/admin/session";
import { db } from "@/lib/server/db";

/*
 * Signing in to the admin panel and out of it. Every attempt is logged in
 * admin_events; too many failures in a while pause signing in.
 */

export type LoginState = { error: string | null; email: string };

/** Failures before one address, or anyone, has to wait. */
const LIMIT_PER_ADDRESS = 5;
const LIMIT_OVERALL = 50;
const WINDOW_MINUTES = 15;
/** A failure always takes this long, whatever was wrong. */
const FAILURE_MS = 700;

/** Only pages of the panel, never another site. */
function safeNext(value: FormDataEntryValue | null): string {
  const path = typeof value === "string" ? value : "";
  return /^\/admin(\/[\w\-/?=&%.]*)?$/.test(path) && !path.startsWith("//")
    ? path
    : "/admin";
}

async function visitor(config: AdminConfig) {
  const list = await headers();
  const address = (
    list.get("x-forwarded-for")?.split(",")[0] ??
    list.get("x-real-ip") ??
    ""
  ).trim();
  return {
    // Kept as a keyed hash: enough to count attempts, not to find anyone.
    ipHash: createHmac("sha256", config.secret)
      .update(`address:${address}`)
      .digest("base64url")
      .slice(0, 22),
    userAgent: (list.get("user-agent") ?? "").slice(0, 300),
  };
}

async function log(
  kind: AdminEventKind,
  email: string,
  who: { ipHash: string; userAgent: string },
) {
  await db()
    .adminEvent.create({ data: { kind, email: email.slice(0, 200), ...who } })
    .catch((error: unknown) => console.error("Admin event not saved", error));
}

const wait = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));

export async function adminLogin(
  _previous: LoginState,
  form: FormData,
): Promise<LoginState> {
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const config = adminConfig();
  if (!config) {
    return {
      error:
        "Admin access is not set up on this server. Add ADMIN_EMAIL, ADMIN_PASSWORD_HASH and ADMIN_SESSION_SECRET (README, Admin panel).",
      email,
    };
  }
  const started = Date.now();
  const who = await visitor(config);

  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000);
  let failures: [number, number];
  try {
    failures = await Promise.all([
      db().adminEvent.count({
        where: {
          kind: "login_failed",
          ipHash: who.ipHash,
          createdAt: { gte: since },
        },
      }),
      db().adminEvent.count({
        where: { kind: "login_failed", createdAt: { gte: since } },
      }),
    ]);
  } catch (error) {
    console.error("Admin sign-in: database unreachable", error);
    return {
      error: "The database cannot be reached, so signing in is paused.",
      email,
    };
  }
  if (failures[0] >= LIMIT_PER_ADDRESS || failures[1] >= LIMIT_OVERALL) {
    await log("login_locked", email, who);
    return {
      error: `Too many attempts. Wait ${WINDOW_MINUTES} minutes, then try again.`,
      email,
    };
  }

  // Both checks always run, so the time taken says nothing.
  const emailMatches = sameText(email, config.email);
  const passwordMatches = await verifyPassword(password, config.passwordHash);
  if (!emailMatches || !passwordMatches) {
    await log("login_failed", email, who);
    await wait(FAILURE_MS - (Date.now() - started));
    const left = LIMIT_PER_ADDRESS - failures[0] - 1;
    return {
      error:
        left > 0 && left <= 2
          ? `That email and password do not match. ${left} ${left === 1 ? "try" : "tries"} left before a ${WINDOW_MINUTES}-minute pause.`
          : "That email and password do not match.",
      email,
    };
  }

  await log("login_ok", email, who);
  (await cookies()).set(
    ADMIN_COOKIE,
    signSession(config),
    sessionCookie(SESSION_HOURS * 3600),
  );
  redirect(safeNext(form.get("next")));
}

export async function adminLogout() {
  const config = adminConfig();
  const store = await cookies();
  const session = readSession(store.get(ADMIN_COOKIE)?.value, config);
  if (config && session) {
    await log("logout", session.email, await visitor(config));
  }
  store.delete(ADMIN_COOKIE);
  redirect("/admin/login");
}
