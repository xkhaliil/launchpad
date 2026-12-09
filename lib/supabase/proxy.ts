import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { supabaseEnv } from "./env";

/** Screens that need a signed-in student. */
const APP_PATHS = [
  "/dashboard",
  "/profile",
  "/cv",
  "/jobs",
  "/documents",
  "/linkedin",
  "/github",
  "/website",
  "/settings",
  "/onboarding",
];
const AUTH_PATHS = ["/login", "/signup"];

const under = (path: string, roots: string[]) =>
  roots.some((root) => path === root || path.startsWith(`${root}/`));

/** Local development only: see lib/server/auth.ts. */
const devUser = () =>
  process.env.NODE_ENV === "development" &&
  Boolean(process.env.LAUNCHPAD_DEV_USER_ID?.trim());

/**
 * Runs on every page request (from proxy.ts):
 * - keeps the Supabase session fresh: an expired access token is refreshed
 *   and the new cookies reach both the page and the browser;
 * - sends signed-out visitors of app screens to log in, and signed-in
 *   visitors of the log-in pages to the app.
 * This is the quick check; every server action and route checks again.
 */
export async function updateSession(request: NextRequest) {
  // Supabase sends people to the Site URL (/) instead of /auth/callback when
  // the callback is missing from its allowed redirect URLs: the sign-in
  // code would sit unused on the home page. Finish the sign-in instead.
  const { pathname, searchParams } = request.nextUrl;
  if (
    pathname === "/" &&
    (searchParams.has("code") ||
      searchParams.has("token_hash") ||
      searchParams.has("error_code"))
  ) {
    const callback = new URL("/auth/callback", request.url);
    callback.search = request.nextUrl.search;
    return NextResponse.redirect(callback);
  }

  let response = NextResponse.next({ request });
  const env = supabaseEnv();
  if (!env || devUser()) return response;

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // A response that sets a session cookie must never be cached, or
        // one person's session could be served to someone else.
        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // Nothing may run between creating the client and this call: it is what
  // refreshes an expired session.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const path = request.nextUrl.pathname;

  let target: URL | null = null;
  if (!signedIn && under(path, APP_PATHS)) {
    target = new URL("/login", request.url);
    target.searchParams.set("next", path + request.nextUrl.search);
  } else if (signedIn && under(path, AUTH_PATHS)) {
    target = new URL("/dashboard", request.url);
  }
  if (!target) return response;

  // Keep any refreshed session cookies on the redirect.
  const redirect = NextResponse.redirect(target);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}
