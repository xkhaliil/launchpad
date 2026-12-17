"use server";

import { updateTag } from "next/cache";
import { NotSignedIn, requireUser } from "@/lib/server/auth";
import { finishesOnboarding, sendWelcome } from "@/lib/server/email/lifecycle";
import { portfolioTag } from "@/lib/server/portfolio-slug";
import { SaveError, saveState } from "@/lib/server/state";
import { startTimer } from "@/lib/server/timing";
import type { AppState } from "@/lib/state/types";

export type SaveResult =
  | { ok: true; history: AppState["history"] }
  | { ok: false; error: string; signedOut?: boolean; retry?: boolean };

/** Saves the slices that changed (see SAVABLE in lib/state/types.ts). */
export async function saveAppState(patch: unknown): Promise<SaveResult> {
  // Timed for the service level objectives (lib/core/slo.ts): a refused
  // change or a signed-out student is not the server failing.
  const timer = startTimer("state.save");
  const result = await save(patch);
  timer.stop(result.ok || !result.retry);
  return result;
}

async function save(patch: unknown): Promise<SaveResult> {
  try {
    const user = await requireUser();
    const welcome = await finishesOnboarding(user, patch);
    const history = await saveState(user, patch);
    // The public portfolio shows the change (or disappears) at once.
    updateTag(portfolioTag(user.id));
    if (welcome) sendWelcome(user);
    return { ok: true, history };
  } catch (error) {
    if (error instanceof NotSignedIn) {
      return { ok: false, error: "You are signed out.", signedOut: true };
    }
    if (error instanceof SaveError) return { ok: false, error: error.message };
    console.error("Saving failed", error);
    return {
      ok: false,
      error:
        "Saving failed. Your changes are kept on this page and will be tried again.",
      retry: true,
    };
  }
}
