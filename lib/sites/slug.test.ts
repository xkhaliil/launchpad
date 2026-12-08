import { describe, expect, it } from "vitest";
import { portfolioBase, portfolioSlug, SLUG_PATTERN, slugBase } from "./slug";

describe("portfolio addresses", () => {
  it("turns any name into a readable address", () => {
    expect(slugBase("Ada Lovelace")).toBe("ada-lovelace");
    expect(slugBase("Zoë O'Brien-Núñez")).toBe("zoe-obrien-nunez");
    expect(slugBase("  ---  ")).toBe("");
    expect(slugBase("A".repeat(60)).length).toBeLessThanOrEqual(28);
  });

  it("falls back to the email, then to 'student'", () => {
    expect(portfolioBase("", "khalil.dev@example.com")).toBe("khalil-dev");
    expect(portfolioBase("李华", "@example.com")).toBe("student");
  });

  it("adds a number of the asked length", () => {
    const fixed = (min: number) => min + 821;
    expect(portfolioSlug("ada-lovelace", fixed)).toBe("ada-lovelace-1821");
    expect(portfolioSlug("ada-lovelace", fixed, 6)).toBe("ada-lovelace-100821");
    expect(SLUG_PATTERN.test("ada-lovelace-1821")).toBe(true);
    expect(SLUG_PATTERN.test("ada-lovelace")).toBe(false);
    expect(SLUG_PATTERN.test("../etc-1234")).toBe(false);
  });
});
