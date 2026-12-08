import { describe, expect, it } from "vitest";
import { can, FREE_LIMITS, planForStatus, PLANS, PRO_PRICE } from "./plans";

describe("plans", () => {
  it("charges €5 a month for Pro", () => {
    expect(PRO_PRICE).toMatchObject({
      amount: 500,
      currency: "eur",
      interval: "month",
    });
    expect(PLANS.find((plan) => plan.id === "pro")?.price).toBe("€5 a month");
  });

  it("limits Free and not Pro", () => {
    expect(can("free", "github-draft", 0)).toBe(true);
    expect(can("free", "github-draft", FREE_LIMITS.githubDrafts)).toBe(false);
    expect(can("free", "github-write")).toBe(false);
    expect(can("free", "tailoring", FREE_LIMITS.tailoredJobs)).toBe(false);
    expect(can("pro", "github-draft", 1000)).toBe(true);
    expect(can("pro", "github-write")).toBe(true);
    expect(can("pro", "tailoring", 1000)).toBe(true);
  });

  it("keeps Pro while Stripe is still collecting, and only then", () => {
    for (const status of ["active", "trialing", "past_due"]) {
      expect(planForStatus(status)).toBe("pro");
    }
    for (const status of [
      "canceled",
      "unpaid",
      "incomplete",
      "incomplete_expired",
      "paused",
      null,
      undefined,
    ]) {
      expect(planForStatus(status)).toBe("free");
    }
  });
});
