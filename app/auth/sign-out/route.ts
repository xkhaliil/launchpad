import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { supabaseEnv } from "@/lib/supabase/env";

/** Supabase's session cookies (split into .0, .1 … when long). */
const SESSION_COOKIE = /^sb-.+-auth-token/;

/**
 * Logging out (lib/supabase/sign-out.ts posts here). Supabase is asked to
 * end this device's session, and the session cookies are cleared in this
 * response whatever it answers. Done in the browser alone, a log-out that
 * cannot reach Supabase keeps the session.
 */
export async function POST(request: NextRequest) {
  // Only this site's own pages may log someone out.
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return new NextResponse(null, { status: 403 });
  }

  const response = new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
  const env = supabaseEnv();
  if (env) {
    const supabase = createServerClient(env.url, env.key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies) => {
          for (const { name, value, options } of cookies) {
            response.cookies.set(name, value, options);
          }
        },
      },
    });
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  }
  for (const { name } of request.cookies.getAll()) {
    if (SESSION_COOKIE.test(name)) {
      response.cookies.set(name, "", { path: "/", maxAge: 0 });
    }
  }
  return response;
}
