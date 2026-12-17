"use server";

import { ZodError } from "zod";
import * as z from "zod";
import type { JobAdDetails } from "@/lib/ai/provider";
import type { CvImport } from "@/lib/core/cv-import";
import { extractKeywords } from "@/lib/core/keywords";
import { can } from "@/lib/core/plans";
import { AiUnavailable } from "@/lib/server/ai/chat";
import { providersFor } from "@/lib/server/ai/keys";
import { startAiTurn } from "@/lib/server/ai/observability";
import {
  draftLetter,
  readCv as readCvText,
  readJobAd as readAd,
  writeLinkedin,
} from "@/lib/server/ai/writer";
import { NotSignedIn, requireUser, type SessionUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { loadState } from "@/lib/server/state";
import { startTimer } from "@/lib/server/timing";
import { profileHasContent } from "@/lib/state/selectors";
import type { LinkedinAiTexts } from "@/lib/state/types";

/*
 * The writing actions. The profile is read from the database, never taken
 * from the browser, and the Pro limits are checked here.
 */

export type AiResult<T> =
  { ok: true; value: T } | { ok: false; error: string; signedOut?: boolean };

/** Something the student can act on. */
class AiProblem extends Error {}

/**
 * Runs one writing action, timed for the service level objectives
 * (lib/core/slo.ts). Only the AI or the server failing counts against it:
 * a signed-out student, a wrong input or a refused key of their own does not.
 */
async function run<T>(
  work: (user: SessionUser) => Promise<T>,
): Promise<AiResult<T>> {
  const timer = startTimer("ai.draft");
  try {
    const value = await work(await requireUser());
    timer.stop(true);
    return { ok: true, value };
  } catch (error) {
    if (error instanceof NotSignedIn) {
      timer.stop(true);
      return { ok: false, error: "You are signed out.", signedOut: true };
    }
    if (error instanceof AiProblem) {
      timer.stop(true);
      return { ok: false, error: error.message };
    }
    if (error instanceof ZodError) {
      timer.stop(true);
      return { ok: false, error: "That text is too short or too long." };
    }
    if (error instanceof AiUnavailable) {
      console.warn("AI unavailable", error.message);
      timer.stop(error.keyRefused);
      return {
        ok: false,
        error: error.keyRefused
          ? "Your AI key was refused. Check it in Settings, under AI for your drafts."
          : "The AI could not answer just now. Try again in a minute.",
      };
    }
    console.error("AI action failed", error);
    timer.stop(false);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}

export type JobAdResult = JobAdDetails & {
  fellBack: boolean;
  keyRefused?: boolean;
};

export type CvResult = {
  cv: CvImport;
  /** "ai": sorted by the AI; "basic": contact details and skills only. */
  read: "ai" | "basic";
  fellBack: boolean;
  keyRefused?: boolean;
};

/**
 * A CV's details, from its text. The file stays in the browser: only the
 * text is sent, and nothing is saved until the student says so.
 */
export async function readCv(text: string): Promise<AiResult<CvResult>> {
  return run(async (user) => {
    const cv = z.string().trim().min(60).max(40_000).parse(text);
    const providers = await providersFor(user.id);
    const { value, fellBack, keyRefused } = await readCvText(
      cv,
      providers,
      startAiTurn(user.id),
    );
    return {
      cv: value,
      read: providers.length > 0 && !fellBack ? "ai" : "basic",
      fellBack,
      keyRefused,
    };
  });
}

/** Company and title from a pasted ad. Only the ad is sent. */
export async function readJobAd(text: string): Promise<AiResult<JobAdResult>> {
  return run(async (user) => {
    const ad = z.string().trim().min(40).max(20_000).parse(text);
    const { value, fellBack, keyRefused } = await readAd(
      ad,
      await providersFor(user.id),
      startAiTurn(user.id),
    );
    return { ...value, fellBack, keyRefused };
  });
}

export type LetterResult = {
  letter: string;
  source: string;
  fellBack: boolean;
  keyRefused?: boolean;
};

/** A cover letter for one saved job ad, or the generic one (null). */
export async function draftCoverLetter(
  jobId: string | null,
): Promise<AiResult<LetterResult>> {
  return run(async (user) => {
    const state = await loadState(user);
    const providers = await providersFor(user.id);
    if (jobId === null) {
      const { value, source, fellBack, keyRefused } = await draftLetter(
        state.profile,
        undefined,
        providers,
        startAiTurn(user.id),
      );
      return { letter: value, source, fellBack, keyRefused };
    }

    const job = state.jobAds.find((item) => item.id === jobId.toLowerCase());
    if (!job) {
      throw new AiProblem(
        "That job ad is still saving. Try again in a second.",
      );
    }
    // Drafting again does not count: the job ad is already tailored.
    const tailored = state.jobAds.filter((item) => item.tailored).length;
    if (!job.tailored && !can(state.plan, "tailoring", tailored)) {
      throw new AiProblem("Tailoring is part of Pro.");
    }
    const { value, source, fellBack, keyRefused } = await draftLetter(
      state.profile,
      {
        company: job.company,
        title: job.title,
        keywords: extractKeywords(job.text),
        text: job.text,
      },
      providers,
      startAiTurn(user.id),
    );
    return { letter: value, source, fellBack, keyRefused };
  });
}

/** LinkedIn's headline, about and experience texts, kept for next time. */
export async function writeLinkedinTexts(): Promise<AiResult<LinkedinAiTexts>> {
  return run(async (user) => {
    const state = await loadState(user);
    const providers = await providersFor(user.id);
    if (providers.length === 0) {
      throw new AiProblem(
        "No AI is set up yet. Add your own key in Settings to use one.",
      );
    }
    if (!profileHasContent(state.profile)) {
      throw new AiProblem(
        "Add a headline and your summary or experience first: the texts are written from them.",
      );
    }
    const texts = await writeLinkedin(
      state.profile,
      providers,
      startAiTurn(user.id),
    );
    await db().linkedinStudio.upsert({
      where: { userId: user.id },
      create: { userId: user.id, doneFields: [], aiTexts: texts },
      update: { aiTexts: texts },
    });
    return texts;
  });
}
