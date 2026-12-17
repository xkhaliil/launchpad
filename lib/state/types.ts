import type { AiSettings } from "@/lib/core/ai-vendors";
import type { ConsistencyField } from "@/lib/core/consistency";
import type { OnboardingVariant } from "@/lib/core/experiments";
import type {
  PlannedCall,
  RepoProposal,
  RepoSummary,
  ScanSettings,
} from "@/lib/core/github/types";
import type { Profile } from "@/lib/core/types";
import type { DocType, LinkedinField, WebsiteTemplate } from "./catalog";

/*
 * Everything a signed-in student's screens show, in one shape. The server
 * builds it from the database (lib/server/state.ts) and the browser keeps a
 * copy (lib/state/store.ts) so edits show at once and are saved behind.
 */

export type ChangeStatus = "proposed" | "applied" | "skipped";

export type ApplicationStatus =
  "saved" | "applied" | "interview" | "offer" | "rejected";

export type WorkMode = "remote" | "hybrid" | "onsite";

/** One line of an application's history. */
export type ApplicationEvent = {
  /** ISO instant. */
  at: string;
  kind: "added" | "status" | "note" | "email";
  text: string;
};

/** A job ad, and the application to it (the tracker on /jobs). */
export type JobAd = {
  id: string;
  company: string;
  title: string;
  text: string;
  /** ISO date. */
  addedOn: string;
  tailored: boolean;
  /** The tailored cover letter, once drafted. */
  letter?: string;
  /** The posting's address. */
  url: string;
  status: ApplicationStatus;
  location: string;
  workMode: WorkMode | null;
  salary: string;
  /** Who to write to: a name, an email, or both. */
  contact: string;
  notes: string;
  prepNotes: string;
  /** "YYYY-MM-DD". */
  deadline: string | null;
  appliedOn: string | null;
  /** ISO instant. */
  interviewAt: string | null;
  events: ApplicationEvent[];
};

/** A file in the documents pack, as stored (compressed). */
export type UploadedDoc = {
  name: string;
  standardName: string;
  mimeType: string;
  size: number;
  originalSize: number;
  uploadedAt: string;
};

/** One dry run or real apply, for the history list. */
export type ApplyRun = {
  at: string;
  dryRun: boolean;
  repos: string[];
  calls: PlannedCall[];
};

/** The GitHub account, as read with the student's token. */
export type GithubAccount = {
  login: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  scopes: string[];
};

export type GithubState = {
  /** null until the student connects a token. */
  connection: GithubAccount | null;
  /** null until the first scan. */
  scannedAt: string | null;
  settings: ScanSettings;
  /** The last scan, every repo the account owns. */
  repos: RepoSummary[];
  proposals: Record<string, RepoProposal>;
  /** The suggested profile bio. */
  bio: ChangeStatus;
  /** Most recent first. */
  runs: ApplyRun[];
};

export type PlatformValues = Partial<Record<ConsistencyField, string>>;

/** LinkedIn texts an AI wrote from the profile facts. */
export type LinkedinAiTexts = {
  headline: string;
  about: string;
  experience: { title: string; text: string }[];
  /** factsFingerprint() of the profile they were written from. */
  fingerprint: string;
  at: string;
  /** Who wrote them, e.g. "Groq · openai/gpt-oss-120b". */
  source: string;
};

export type AppState = {
  account: {
    email: string;
    /** The GitHub or Google profile picture; null: initials instead. */
    avatarUrl: string | null;
  };
  onboarded: boolean;
  profile: Profile;
  /**
   * What other platforms show today, for the consistency checker: LinkedIn
   * (it has no API, so it is what the student pasted) and GitHub (read
   * from the API).
   */
  sources: { linkedin: PlatformValues; github: PlatformValues };
  github: GithubState;
  linkedin: { done: LinkedinField[]; banner: number; colour: string };
  /** LinkedIn texts the AI wrote on request; null: none yet. */
  linkedinAi: LinkedinAiTexts | null;
  coverLetter: string;
  jobAds: JobAd[];
  website: {
    template: WebsiteTemplate;
    colour: string;
    subdomain: string;
    published: boolean;
    /** The public address, /portfolio/<slug>; set by the server only. */
    slug: string | null;
  };
  documents: Partial<Record<DocType, UploadedDoc>>;
  nonEu: boolean;
  /** Who writes drafts: Launchpad's AI or the student's own key. */
  ai: AiSettings;
  /** Set by Stripe only (lib/server/billing.ts). */
  plan: "free" | "pro";
  billing: {
    /** Stripe is set up on the server, so checkout can open. */
    available: boolean;
    /** There is a Stripe customer, so the billing portal can open. */
    hasAccount: boolean;
    /** Stripe's subscription status: active, past_due, canceled, … */
    status: string | null;
    /** When the paid month ends: it renews, or Pro stops if cancelled. */
    periodEnd: string | null;
    cancelAtPeriodEnd: boolean;
  };
  /** Readiness over time, oldest first. */
  history: { at: string; score: number }[];
  /**
   * The A/B variants this student is in (lib/core/experiments.ts). Set by
   * the server from the account's id; never saved from the browser.
   */
  experiments: { onboardingLength: OnboardingVariant };
};

/**
 * What the browser saves directly. GitHub, documents, the account, the plan
 * and the history change only through their own server actions.
 */
export const SAVABLE = [
  "onboarded",
  "profile",
  "sources",
  "linkedin",
  "coverLetter",
  "jobAds",
  "website",
  "nonEu",
] as const;

export type SavableKey = (typeof SAVABLE)[number];
export type StatePatch = Partial<Pick<AppState, SavableKey>>;
