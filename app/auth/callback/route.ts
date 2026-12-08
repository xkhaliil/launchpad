import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ensureUser } from "@/lib/server/state";
import { createClient } from "@/lib/supabase/server";

/**
 * Where every sign-in comes back: the emailed link and GitHub / Google.
 * It starts the session, creates the account's rows on the first visit, and
 * sends new accounts to onboarding.
 *
 * With `link=github|google` it is a second sign-in method being connected
 * from Settings: it goes back there, with the result, either way.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next");
  // Only paths inside the app, never another site.
  const next =
    nextParam?.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/dashboard";
  const linkParam = searchParams.get("link");
  const link =
    linkParam === "github" || linkParam === "google" ? linkParam : null;
  // Supabase reports a refused sign-in or link here (e.g. cancelled, or
  // identity_already_exists when the account belongs to someone else).
  const refused = searchParams.get("error_code") ?? searchParams.get("error");

  const toSettings = (result: string) =>
    NextResponse.redirect(`${origin}/settings?link=${link}&${result}#sign-in`);

  if (refused) {
    return link
      ? toSettings(`link_error=${encodeURIComponent(refused)}`)
      : NextResponse.redirect(`${origin}/login?error=provider`);
  }

  const supabase = await createClient();
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("No sign-in code.") };
  if (link) return toSettings(error ? "link_error=failed" : "linked=1");
  if (error) return NextResponse.redirect(`${origin}/login?error=link`);

  let destination = next;
  try {
    const user = await currentUser();
    if (user) {
      await ensureUser(user);
      const row = await db().user.findUnique({
        where: { id: user.id },
        select: { onboardingDone: true },
      });
      if (!row?.onboardingDone) destination = "/onboarding";
    }
  } catch (problem) {
    // The database being unreachable should not block signing in.
    console.error("After sign-in", problem);
  }
  return NextResponse.redirect(`${origin}${destination}`);
}
