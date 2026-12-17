import { DEFAULT_SCAN_SETTINGS } from "@/lib/core/github/types";
import type { Profile } from "@/lib/core/types";
import { ACCENT_COLOURS } from "./catalog";
import type { AppState, GithubState } from "./types";

/* What a new account starts with: nothing made up, only empty fields. */

export function emptyProfile(email = ""): Profile {
  return {
    fullName: "",
    headline: "",
    summary: "",
    location: "",
    email,
    phone: "",
    links: {},
    targetRole: "",
    experienceLevel: "graduate",
    experiences: [],
    projects: [],
    educations: [],
    skills: [],
    languages: [],
    certifications: [],
  };
}

export function emptyGithub(): GithubState {
  return {
    connection: null,
    scannedAt: null,
    settings: { ...DEFAULT_SCAN_SETTINGS },
    repos: [],
    proposals: {},
    bio: "proposed",
    runs: [],
  };
}

export function emptyState(email = ""): AppState {
  return {
    account: { email, avatarUrl: null },
    onboarded: false,
    profile: emptyProfile(email),
    sources: { linkedin: {}, github: {} },
    github: emptyGithub(),
    linkedin: { done: [], banner: 0, colour: ACCENT_COLOURS[0] },
    linkedinAi: null,
    coverLetter: "",
    jobAds: [],
    website: {
      template: "minimal",
      colour: ACCENT_COLOURS[0],
      subdomain: "",
      published: false,
      slug: null,
    },
    documents: {},
    nonEu: false,
    ai: { choice: null, launchpad: null, keys: [] },
    plan: "free",
    billing: {
      available: false,
      hasAccount: false,
      status: null,
      periodEnd: null,
      cancelAtPeriodEnd: false,
    },
    history: [],
    experiments: { onboardingLength: "control" },
  };
}
