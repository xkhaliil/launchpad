import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Runs before every page request (Next 16 renamed middleware to proxy).
 * For now it only keeps the Supabase session fresh.
 */
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Skip static files (the MediaPipe runtime too), the Stripe and Supabase
  // hooks (no session there), logging out (it clears the session itself)
  // and the place suggestions (the same for everyone, one per keystroke).
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|fonts/|textures/|mediapipe/|api/stripe/|api/auth/email|api/places|auth/sign-out|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|woff2?|wasm)$).*)",
  ],
};
