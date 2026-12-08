"use client";

import * as actions from "@/app/actions/ai-keys";
import type { KeyResult } from "@/app/actions/ai-keys";
import type { AiVendor } from "@/lib/core/ai-vendors";
import { notify } from "./notices";
import { toLogin } from "./navigate";
import { applyServerState } from "./store";

/*
 * The student's AI choice and keys, in the browser. The key goes to the
 * server once, when saved; afterwards only its last four characters exist
 * here.
 */

async function call(action: () => Promise<KeyResult>): Promise<boolean> {
  try {
    const result = await action();
    if (result.ok) {
      applyServerState({ ai: result.value });
      return true;
    }
    notify(result.error);
    if (result.signedOut) toLogin();
  } catch {
    notify("Launchpad could not reach the server. Check your connection.");
  }
  return false;
}

export const saveAiKey = (vendor: AiVendor, key: string) =>
  call(() => actions.saveAiKey(vendor, key));

export const removeAiKey = (vendor: AiVendor) =>
  call(() => actions.removeAiKey(vendor));

export const chooseAi = (choice: AiVendor | null) =>
  call(() => actions.chooseAi(choice));

export const chooseAiModel = (vendor: AiVendor, model: string) =>
  call(() => actions.chooseAiModel(vendor, model));
