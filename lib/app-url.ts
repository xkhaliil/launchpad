/**
 * This site's address, for links that leave it: emails, Stripe's return
 * pages and the student's public website link.
 *
 * - NEXT_PUBLIC_APP_URL when it is set (the custom domain, in production);
 * - on Vercel without it, the project's production domain, which Vercel
 *   passes to every build;
 * - otherwise the local dev server.
 *
 * Both names are NEXT_PUBLIC_, so the browser and the server agree.
 */
export function appUrl(): string {
  const set = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const vercel = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const url = set || (vercel ? `https://${vercel}` : "http://localhost:3000");
  return url.replace(/\/+$/, "");
}
