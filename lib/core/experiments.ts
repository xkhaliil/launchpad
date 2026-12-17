/*
 * A/B experiments: a feature flag that splits users into two variants.
 *
 * A student's variant comes from a hash of their id, so it is the same on
 * every visit and every device, needs no cookie and no extra column, and the
 * browser cannot pick it: the server sends it with the app state. Only
 * accounts made after the experiment started take part, because older ones
 * already saw the old flow.
 *
 * The flag is EXPERIMENT_ONBOARDING_LENGTH: unset or "split" runs the test,
 * "off" shows everyone the control, "control" or "short" forces one variant
 * (to look at it, or to roll the winner out).
 */

export const ONBOARDING_LENGTH = {
  key: "onboarding-length",
  /** Accounts made from this moment take part. */
  startedAt: "2026-12-17T00:00:00.000Z",
  /** Share of new accounts in "short", in percent. */
  split: 50,
  hypothesis:
    "We believe that a shorter onboarding (4 steps instead of 6, with Education and GitHub moved to later) will let more new students reach their dashboard, as measured by the share of sign-ups who finish onboarding.",
  metric: "Finished onboarding",
  guardrails: ["Connected GitHub", "Added a degree"],
  /** Fewer than this per variant: too early to call. */
  minimumPerVariant: 100,
} as const;

export type OnboardingVariant = "control" | "short";

export const VARIANT_LABELS: Record<OnboardingVariant, string> = {
  control: "Control: 6 steps",
  short: "Short: 4 steps",
};

export type FlagSetting = "split" | "off" | OnboardingVariant;

/** The flag's value, read leniently: anything unknown runs the split. */
export function flagSetting(value: string | undefined | null): FlagSetting {
  const clean = value?.trim().toLowerCase();
  return clean === "off" || clean === "control" || clean === "short"
    ? clean
    : "split";
}

/** FNV-1a, 32 bits: fast, stable, and well spread for ids. */
function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** 0 to 99, the same for the same user and experiment. */
export function bucket(userId: string, experiment: string): number {
  return fnv1a(`${experiment}:${userId}`) % 100;
}

/** Whether an account made at `createdAt` takes part. */
export function inExperiment(createdAt: Date): boolean {
  return createdAt.getTime() >= Date.parse(ONBOARDING_LENGTH.startedAt);
}

/** Which onboarding a student sees. */
export function onboardingVariant(
  userId: string,
  createdAt: Date,
  flag: FlagSetting = "split",
): OnboardingVariant {
  if (flag === "off") return "control";
  if (flag === "control" || flag === "short") return flag;
  if (!inExperiment(createdAt)) return "control";
  return bucket(userId, ONBOARDING_LENGTH.key) < ONBOARDING_LENGTH.split
    ? "short"
    : "control";
}

/* ------------------------------------------------------------- results --- */

export type Arm = { users: number; converted: number };

/** Standard normal cumulative distribution (Abramowitz and Stegun 7.1.26). */
function normalCdf(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf =
    1 -
    t *
      (0.254829592 +
        t *
          (-0.284496736 +
            t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) *
      Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

export type Comparison = {
  control: number | null;
  variant: number | null;
  /** Variant minus control, in percentage points. */
  difference: number | null;
  /** Two-sided p-value of a two-proportion z-test. */
  pValue: number | null;
  enoughData: boolean;
  verdict: "too early" | "variant wins" | "control wins" | "no difference";
};

/** Conversion of each arm and whether the gap is more than chance. */
export function compareArms(
  control: Arm,
  variant: Arm,
  minimum: number = ONBOARDING_LENGTH.minimumPerVariant,
): Comparison {
  const rate = (arm: Arm) => (arm.users > 0 ? arm.converted / arm.users : null);
  const a = rate(control);
  const b = rate(variant);
  const enoughData = control.users >= minimum && variant.users >= minimum;
  if (a === null || b === null) {
    return {
      control: a,
      variant: b,
      difference: null,
      pValue: null,
      enoughData,
      verdict: "too early",
    };
  }
  const pooled =
    (control.converted + variant.converted) / (control.users + variant.users);
  const spread = Math.sqrt(
    pooled * (1 - pooled) * (1 / control.users + 1 / variant.users),
  );
  const pValue =
    spread === 0 ? 1 : 2 * (1 - normalCdf(Math.abs((b - a) / spread)));
  const verdict = !enoughData
    ? "too early"
    : pValue >= 0.05
      ? "no difference"
      : b > a
        ? "variant wins"
        : "control wins";
  return {
    control: a,
    variant: b,
    difference: (b - a) * 100,
    pValue,
    enoughData,
    verdict,
  };
}
