import { cache } from "react";
import { currentUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export type SessionUser = {
  name: string;
  email: string;
  /** The GitHub or Google profile picture, when signed in with one. */
  avatarUrl: string | null;
  plan: "free" | "pro";
};

/**
 * The signed-in visitor for the landing page (navbar, account menu and the
 * calls to action), or `null`. The name is the profile's full name, or the
 * start of the email before onboarding. Looked up once per request however
 * many parts of the page ask.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  try {
    const user = await currentUser();
    if (!user) return null;
    // Without the database the email still gives a name.
    const row = await Promise.resolve()
      .then(() =>
        db().user.findUnique({
          where: { id: user.id },
          select: { plan: true, profile: { select: { fullName: true } } },
        }),
      )
      .catch(() => null);
    return {
      name: row?.profile?.fullName.trim() || user.email.split("@")[0] || "You",
      email: user.email,
      avatarUrl: user.avatarUrl ?? null,
      // As in the app (lib/server/state.ts): any paid plan counts as Pro.
      plan: row && row.plan !== "free" ? "pro" : "free",
    };
  } catch {
    return null;
  }
});

export { initials } from "@/lib/core/avatar";
