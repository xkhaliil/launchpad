import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";

/*
 * The admin's session: a cookie holding who signed in and until when,
 * signed with ADMIN_SESSION_SECRET (HMAC-SHA256), so it cannot be made or
 * changed without the secret. It is separate from students' Supabase
 * sessions. Changing the password (ADMIN_PASSWORD_HASH) ends every session.
 */

export const ADMIN_COOKIE = "lp_admin";
export const SESSION_HOURS = 8;

export type AdminConfig = {
  email: string;
  passwordHash: string;
  secret: Buffer;
};

export type AdminSession = { email: string; expiresAt: number };

/** The admin settings, or null when this server has none (or bad ones). */
export function adminConfig(): AdminConfig | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const secret = Buffer.from(
    process.env.ADMIN_SESSION_SECRET?.trim() ?? "",
    "base64",
  );
  if (!email || !passwordHash?.startsWith("scrypt:") || secret.length < 32) {
    return null;
  }
  return { email, passwordHash, secret };
}

/** Changes with the password, so older sessions stop working. */
function version(config: AdminConfig): string {
  return createHash("sha256")
    .update(config.passwordHash)
    .digest("base64url")
    .slice(0, 16);
}

function mac(config: AdminConfig, payload: string): Buffer {
  return createHmac("sha256", config.secret).update(payload).digest();
}

export function signSession(config: AdminConfig, now = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({
      e: config.email,
      v: version(config),
      exp: now + SESSION_HOURS * 3_600_000,
    }),
  ).toString("base64url");
  return `${payload}.${mac(config, payload).toString("base64url")}`;
}

export function readSession(
  token: string | undefined,
  config: AdminConfig | null,
  now = Date.now(),
): AdminSession | null {
  if (!token || !config) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const given = Buffer.from(signature, "base64url");
  const expected = mac(config, payload);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (
      data.e !== config.email ||
      data.v !== version(config) ||
      typeof data.exp !== "number" ||
      data.exp <= now
    ) {
      return null;
    }
    return { email: data.e, expiresAt: data.exp };
  } catch {
    return null;
  }
}

export function sessionCookie(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

/** Compares two strings in constant time (an email, say). */
export function sameText(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

/**
 * proxy.ts, for every /admin request: the panel needs a session, the
 * sign-in page none. Nothing here is cached or indexed.
 */
export function adminGate(request: NextRequest): NextResponse {
  const session = readSession(
    request.cookies.get(ADMIN_COOKIE)?.value,
    adminConfig(),
  );
  const { pathname, search } = request.nextUrl;
  let response: NextResponse;
  if (pathname === "/admin/login") {
    response = session
      ? NextResponse.redirect(new URL("/admin", request.url))
      : NextResponse.next();
  } else if (session) {
    response = NextResponse.next();
  } else {
    const login = new URL("/admin/login", request.url);
    if (pathname !== "/admin")
      login.searchParams.set("next", pathname + search);
    response = NextResponse.redirect(login);
  }
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
