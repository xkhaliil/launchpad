import { linkedinFromTemplates } from "@/lib/ai/mock";
import type { LinkedinSuggestions } from "@/lib/ai/provider";
import { factsFingerprint } from "@/lib/core/ai-facts";
import type { Profile } from "@/lib/core/types";
import type { LinkedinAiTexts } from "./types";

/** The AI's texts no longer match the profile: it changed since. */
export function linkedinAiStale(
  profile: Profile,
  ai: LinkedinAiTexts | null,
): boolean {
  return !!ai && ai.fingerprint !== factsFingerprint(profile);
}

/**
 * LinkedIn's texts: the AI's when it wrote them, otherwise rearranged from
 * the profile. After a profile change the AI's experience texts give way
 * to the profile's (the roles may have changed); the headline and about
 * stay until the student rewrites them.
 */
export function linkedinTexts(
  profile: Profile,
  ai: LinkedinAiTexts | null,
): LinkedinSuggestions {
  const base = linkedinFromTemplates(profile);
  if (!ai) return base;
  return {
    ...base,
    headline: ai.headline,
    about: ai.about,
    experience: linkedinAiStale(profile, ai) ? base.experience : ai.experience,
  };
}
