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
  // Skip static files (the MediaPipe runtime too) and the Stripe and
  // Supabase hooks: no session there.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|fonts/|textures/|mediapipe/|api/stripe/|api/auth/email|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|woff2?|wasm)$).*)",
  ],
};
