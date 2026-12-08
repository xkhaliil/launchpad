import { describe, expect, it } from "vitest";
import { sampleProfile } from "@/lib/testing/fixtures";
import {
  factsFingerprint,
  inventedNumbers,
  numbersIn,
  profileFacts,
} from "./ai-facts";

describe("profile facts for the AI", () => {
  it("sends what the writing needs and no contact details", () => {
    const facts = profileFacts(sampleProfile);
    expect(facts).toContain(sampleProfile.targetRole);
    expect(facts).toContain(sampleProfile.experiences[0].company);
    expect(facts).toContain(sampleProfile.experiences[0].bullets[0]);
    expect(facts).toContain(sampleProfile.skills[0].name);
    expect(facts).not.toContain(sampleProfile.fullName);
    expect(facts).not.toContain(sampleProfile.email);
    if (sampleProfile.phone) expect(facts).not.toContain(sampleProfile.phone);
    for (const link of Object.values(sampleProfile.links)) {
      if (link) expect(facts).not.toContain(link);
    }
  });

  it("changes its fingerprint when a fact changes, not otherwise", () => {
    const before = factsFingerprint(sampleProfile);
    expect(factsFingerprint({ ...sampleProfile })).toBe(before);
    expect(
      factsFingerprint({ ...sampleProfile, summary: "Something new." }),
    ).not.toBe(before);
    // The email is not a fact the texts use.
    expect(
      factsFingerprint({ ...sampleProfile, email: "new@example.com" }),
    ).toBe(before);
  });
});

describe("invented numbers", () => {
  it("reads numbers the way people write them", () => {
    expect(numbersIn("Cut costs by 40% for 1,200 users in 2024-09")).toEqual([
      "40",
      "1200",
      "2024",
      "9",
    ]);
    expect(numbersIn("[ADD: 3 reasons] none here")).toEqual([]);
  });

  it("flags numbers the sources do not contain", () => {
    const facts = "Reduced build time by 35% across 4 services (2023-06).";
    expect(
      inventedNumbers("I reduced build time by 35% in June 2023.", facts),
    ).toEqual([]);
    expect(
      inventedNumbers("I reduced build time by 50% for 10,000 users.", facts),
    ).toEqual(["50", "10000"]);
  });
});
