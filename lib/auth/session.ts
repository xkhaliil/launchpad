import { currentUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export type SessionUser = {
  name: string;
  /** The GitHub or Google profile picture, when signed in with one. */
  avatarUrl: string | null;
};

/**
 * The signed-in visitor for the landing page navbar, or `null`. The name is
 * the profile's full name, or the start of the email before onboarding.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const user = await currentUser();
    if (!user) return null;
    // Without the database the email still gives a name.
    const profile = await Promise.resolve()
      .then(() =>
        db().profile.findUnique({
          where: { userId: user.id },
          select: { fullName: true },
        }),
      )
      .catch(() => null);
    return {
      name: profile?.fullName.trim() || user.email.split("@")[0] || "You",
      avatarUrl: user.avatarUrl ?? null,
    };
  } catch {
    return null;
  }
}

export { initials } from "@/lib/core/avatar";
