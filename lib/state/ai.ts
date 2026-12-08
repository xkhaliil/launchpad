"use client";

import * as actions from "@/app/actions/ai";
import type { AiResult } from "@/app/actions/ai";
import { jobAdFromText } from "@/lib/ai/mock";
import type { JobAdDetails } from "@/lib/ai/provider";
import { notify } from "./notices";
import { toLogin } from "./navigate";
import { applyServerState, flushSaves } from "./store";

/*
 * Writing, in the browser: each draft is written on the server
 * (app/actions/ai.ts) from the saved profile, so unsaved edits are saved
 * first. Problems are shown as notices.
 */

const BUSY =
  "The AI is busy, so this draft comes from templates. Draft again in a minute for an AI version.";
const REFUSED =
  "Your AI key was refused, so this draft comes from templates. Check it in Settings, under AI for your drafts.";

async function call<T>(action: () => Promise<AiResult<T>>) {
  try {
    const result = await action();
    if (result.ok) return result.value;
    notify(result.error);
    if (result.signedOut) toLogin();
  } catch {
    notify("Launchpad could not reach the server. Check your connection.");
  }
  return null;
}

/** Company and title from a pasted ad; the templates' guess if it failed. */
export async function readJobAd(text: string): Promise<JobAdDetails> {
  try {
    const result = await actions.readJobAd(text);
    if (result.ok) {
      const { company, title } = result.value;
      return { company, title };
    }
    if (result.signedOut) toLogin();
  } catch {
    // Offline: the templates can still guess.
  }
  return jobAdFromText(text);
}

/** A cover letter for a saved job ad, or the generic one (null). */
export async function draftCoverLetter(
  jobId: string | null,
): Promise<string | null> {
  await flushSaves();
  const result = await call(() => actions.draftCoverLetter(jobId));
  if (result?.fellBack) notify(result.keyRefused ? REFUSED : BUSY);
  return result?.letter ?? null;
}

/** Has the AI write LinkedIn's texts; they replace the template ones. */
export async function writeLinkedinTexts(): Promise<boolean> {
  await flushSaves();
  const texts = await call(() => actions.writeLinkedinTexts());
  if (!texts) return false;
  applyServerState({ linkedinAi: texts });
  return true;
}
