import { describe, expect, it } from "vitest";
import {
  bucket,
  compareArms,
  flagSetting,
  inExperiment,
  ONBOARDING_LENGTH,
  onboardingVariant,
} from "./experiments";

const AFTER = new Date("2026-12-18T10:00:00Z");
const BEFORE = new Date("2026-12-01T10:00:00Z");

function ids(count: number): string[] {
  return Array.from(
    { length: count },
    (_, index) =>
      `${index.toString(16).padStart(8, "0")}-1f2e-4a3b-9c8d-${(index * 7919).toString(16).padStart(12, "0")}`,
  );
}

describe("flagSetting", () => {
  it("reads the known values and runs the split for anything else", () => {
    expect(flagSetting("off")).toBe("off");
    expect(flagSetting(" SHORT ")).toBe("short");
    expect(flagSetting("control")).toBe("control");
    expect(flagSetting(undefined)).toBe("split");
    expect(flagSetting("yes please")).toBe("split");
  });
});

describe("bucket", () => {
  it("is stable for a user and differs between experiments", () => {
    const id = "6f1c2b9e-3d4a-4f5b-8c7d-112233445566";
    expect(bucket(id, "a")).toBe(bucket(id, "a"));
    expect(bucket(id, "a")).toBeGreaterThanOrEqual(0);
    expect(bucket(id, "a")).toBeLessThan(100);
    const spread = new Set(ids(50).map((user) => bucket(user, "a")));
    expect(spread.size).toBeGreaterThan(25);
  });
});

describe("onboardingVariant", () => {
  it("splits new accounts close to the configured share", () => {
    const users = ids(2000);
    const short = users.filter(
      (id) => onboardingVariant(id, AFTER) === "short",
    ).length;
    expect(short / users.length).toBeGreaterThan(0.45);
    expect(short / users.length).toBeLessThan(0.55);
  });

  it("gives the same answer every time for the same student", () => {
    const [id] = ids(1);
    expect(onboardingVariant(id, AFTER)).toBe(onboardingVariant(id, AFTER));
  });

  it("keeps accounts made before the start on the control", () => {
    expect(inExperiment(BEFORE)).toBe(false);
    expect(
      ids(200).every((id) => onboardingVariant(id, BEFORE) === "control"),
    ).toBe(true);
  });

  it("follows the flag: off, or one variant forced", () => {
    const users = ids(100);
    expect(
      users.every((id) => onboardingVariant(id, AFTER, "off") === "control"),
    ).toBe(true);
    expect(
      users.every((id) => onboardingVariant(id, BEFORE, "short") === "short"),
    ).toBe(true);
  });

  it("starts on the date in the config", () => {
    expect(inExperiment(new Date(ONBOARDING_LENGTH.startedAt))).toBe(true);
  });
});

describe("compareArms", () => {
  it("is too early below the minimum sample", () => {
    const result = compareArms(
      { users: 20, converted: 10 },
      { users: 20, converted: 16 },
    );
    expect(result.verdict).toBe("too early");
    expect(result.difference).toBeCloseTo(30);
  });

  it("finds a real difference on large samples", () => {
    const result = compareArms(
      { users: 1000, converted: 600 },
      { users: 1000, converted: 680 },
    );
    expect(result.pValue).toBeLessThan(0.001);
    expect(result.verdict).toBe("variant wins");
  });

  it("calls a small gap no difference", () => {
    const result = compareArms(
      { users: 500, converted: 300 },
      { users: 500, converted: 305 },
    );
    expect(result.pValue).toBeGreaterThan(0.5);
    expect(result.verdict).toBe("no difference");
  });

  it("handles an empty arm", () => {
    const result = compareArms(
      { users: 0, converted: 0 },
      { users: 5, converted: 2 },
    );
    expect(result.control).toBeNull();
    expect(result.verdict).toBe("too early");
  });
});
