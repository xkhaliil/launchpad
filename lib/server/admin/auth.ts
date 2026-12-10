import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ADMIN_COOKIE,
  type AdminSession,
  adminConfig,
  readSession,
} from "./session";

/**
 * Every admin page and route starts here (proxy.ts checks first too): the
 * signed-in admin, or off to the sign-in page.
 */
export async function requireAdmin(): Promise<AdminSession> {
  // Admin pages render only for a real request, never in a prerender or a
  // prefetch: they read the clock and private data.
  await connection();
  const session = readSession(
    (await cookies()).get(ADMIN_COOKIE)?.value,
    adminConfig(),
  );
  if (!session) redirect("/admin/login");
  return session;
}

/** For route handlers: the session or null, no redirect. */
export async function adminSession(): Promise<AdminSession | null> {
  return readSession((await cookies()).get(ADMIN_COOKIE)?.value, adminConfig());
}
