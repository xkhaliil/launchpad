/**
 * Supabase connection settings from .env.local, or null when this machine
 * has none (then sign-in and the app's data are unavailable). The key is
 * meant to be public; access is controlled by row-level security.
 */
export function supabaseEnv(): { url: string; key: string } | null {
  // Written out in full so Next can inline them in the browser bundle.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export function requireSupabaseEnv(): { url: string; key: string } {
  const env = supabaseEnv();
  if (!env) {
    throw new Error(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local.",
    );
  }
  return env;
}
