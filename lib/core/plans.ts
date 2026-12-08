/**
 * Plans, the Pro price and the Free limits (plan.md, section 9), in one
 * place: the server enforces them, the screens explain them.
 */

export type PlanId = "free" | "pro";

/**
 * What Pro costs. Changing a value here makes a new Stripe price on the
 * next checkout; people already subscribed keep the price they signed up at.
 */
export const PRO_PRICE = {
  /** In cents. */
  amount: 500,
  currency: "eur",
  interval: "month",
  label: "€5 a month",
} as const;

/** What Free allows. Pro has no limits. */
export const FREE_LIMITS = {
  /** Repos with a drafted proposal. */
  githubDrafts: 3,
  /** Job ads with a tailored CV and letter. */
  tailoredJobs: 0,
};

export const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "€0",
    features: [
      "Full profile, CV and ATS check",
      "Generic cover letter",
      "GitHub audit, bio and 3 drafted repos",
      "Documents, LinkedIn and website",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    price: PRO_PRICE.label,
    features: [
      "Everything in Free",
      "Tailored CV and letter for every job",
      "Drafts for all your repos",
      "Repo changes written to GitHub, with undo",
    ],
  },
] as const satisfies readonly {
  id: PlanId;
  name: string;
  price: string;
  features: readonly string[];
}[];

export type Feature = "github-draft" | "github-write" | "tailoring";

/**
 * Whether the plan allows one more use of a feature, given how many are
 * already used (repos drafted, job ads tailored).
 */
export function can(plan: PlanId, feature: Feature, used = 0): boolean {
  if (plan === "pro") return true;
  switch (feature) {
    case "github-draft":
      return used < FREE_LIMITS.githubDrafts;
    case "tailoring":
      return used < FREE_LIMITS.tailoredJobs;
    case "github-write":
      return false;
  }
}

/**
 * Stripe subscription status → plan. Pro while Stripe is still collecting:
 * active, trialing, or past_due (Stripe retries the card for a while before
 * it gives up). Everything else is Free.
 */
export function planForStatus(status: string | null | undefined): PlanId {
  return status === "active" || status === "trialing" || status === "past_due"
    ? "pro"
    : "free";
}
