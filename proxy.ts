import type { NextRequest } from "next/server";
import { adminGate } from "@/lib/server/admin/session";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Runs before every page request (Next 16 renamed middleware to proxy).
 * The admin panel checks its own session (lib/server/admin/session.ts);
 * everything else keeps the student's Supabase session fresh.
 */
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/admin" || path.startsWith("/admin/")) {
    return adminGate(request);
  }
  return updateSession(request);
}

export const config = {
  // Skip static files (the MediaPipe runtime and PDF.js worker too), the
  // Stripe and Supabase hooks (no session there), logging out (it clears
  // the session itself) and the place suggestions (the same for everyone,
  // one per keystroke).
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|fonts/|textures/|mediapipe/|pdfjs/|api/stripe/|api/auth/email|api/places|auth/sign-out|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|woff2?|wasm)$).*)",
  ],
};
