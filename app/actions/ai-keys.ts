"use server";

import * as z from "zod";
import {
  AI_VENDOR_IDS,
  type AiSettings,
  type AiVendor,
} from "@/lib/core/ai-vendors";
import {
  aiSettings,
  KeyProblem,
  removeKey,
  saveKey,
  setChoice,
  setModel,
} from "@/lib/server/ai/keys";
import { NotSignedIn, requireUser, type SessionUser } from "@/lib/server/auth";
import { ensureUser } from "@/lib/server/state";

/*
 * The student's own AI keys and which AI writes their drafts. Every action
 * returns the AI settings as the browser may see them: never a key.
 */

export type KeyResult =
  | { ok: true; value: AiSettings }
  | { ok: false; error: string; signedOut?: boolean };

const vendor = z.enum(AI_VENDOR_IDS);

async function run(work: (user: SessionUser) => Promise<void>) {
  try {
    const user = await requireUser();
    await ensureUser(user);
    await work(user);
    return { ok: true, value: await aiSettings(user.id) } as const;
  } catch (error) {
    if (error instanceof NotSignedIn) {
      return {
        ok: false,
        error: "You are signed out.",
        signedOut: true,
      } as const;
    }
    if (error instanceof KeyProblem) {
      return { ok: false, error: error.message } as const;
    }
    if (error instanceof z.ZodError) {
      return { ok: false, error: "That choice is not valid." } as const;
    }
    // Never log the error as is: it could carry the pasted key.
    console.error(
      "AI key action failed:",
      error instanceof Error ? error.name : "unknown",
    );
    return {
      ok: false,
      error: process.env.TOKEN_ENCRYPTION_KEY?.trim()
        ? "Something went wrong. Try again."
        : "Keys cannot be stored yet: the server has no TOKEN_ENCRYPTION_KEY.",
    } as const;
  }
}

/** Checks the key with its company, then stores it encrypted. */
export async function saveAiKey(
  which: AiVendor,
  key: string,
): Promise<KeyResult> {
  return run(async (user) => {
    await saveKey(user, vendor.parse(which), z.string().max(1000).parse(key));
  });
}

export async function removeAiKey(which: AiVendor): Promise<KeyResult> {
  return run((user) => removeKey(user, vendor.parse(which)));
}

/** Launchpad's AI (null) or one of the student's keys. */
export async function chooseAi(choice: AiVendor | null): Promise<KeyResult> {
  return run((user) => setChoice(user, vendor.nullable().parse(choice)));
}

export async function chooseAiModel(
  which: AiVendor,
  model: string,
): Promise<KeyResult> {
  return run((user) =>
    setModel(user, vendor.parse(which), z.string().max(80).parse(model)),
  );
}
