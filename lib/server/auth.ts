import { avatarFromMetadata } from "@/lib/core/avatar";
import { supabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/*
 * Who is signed in, for server code. Every server action and route that
 * touches the database starts here, and every query is scoped to this id.
 */

export type SessionUser = {
  id: string;
  email: string;
  /** The GitHub or Google profile picture, when signed in with one. */
  avatarUrl?: string | null;
};

export class NotSignedIn extends Error {
  constructor() {
    super("Not signed in.");
  }
}

/**
 * Local development only: LAUNCHPAD_DEV_USER_ID signs every request in as
 * that user, so the app can be tried against a local database without
 * Supabase Auth. It is ignored unless NODE_ENV is "development".
 */
function devUser(): SessionUser | null {
  const id = process.env.LAUNCHPAD_DEV_USER_ID?.trim();
  if (process.env.NODE_ENV !== "development" || !id) return null;
  return { id, email: process.env.LAUNCHPAD_DEV_USER_EMAIL ?? "dev@localhost" };
}

export async function currentUser(): Promise<SessionUser | null> {
  const dev = devUser();
  if (dev) return dev;
  if (!supabaseEnv()) return null;
  const supabase = await createClient();
  // getClaims verifies the token's signature; getSession would not.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    avatarUrl: avatarFromMetadata(claims.user_metadata),
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new NotSignedIn();
  return user;
}
