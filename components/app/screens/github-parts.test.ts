import { describe, expect, it } from "vitest";
import { formatDuration, pageItems } from "./github-parts";

/* Page numbers are 0-based here and shown 1-based. */
const shown = (page: number, pages: number) =>
  pageItems(page, pages).map((item) => (item === "gap" ? "…" : item + 1));

describe("GitHub list pages", () => {
  it("shows every page when there are few", () => {
    expect(shown(0, 4)).toEqual([1, 2, 3, 4]);
  });

  it("keeps the ends and the pages around the current one", () => {
    expect(shown(0, 12)).toEqual([1, 2, 3, 4, "…", 12]);
    expect(shown(5, 12)).toEqual([1, "…", 5, 6, 7, "…", 12]);
    expect(shown(11, 12)).toEqual([1, "…", 9, 10, 11, 12]);
  });

  it("writes durations as seconds, then minutes", () => {
    expect(formatDuration(8_400)).toBe("8 s");
    expect(formatDuration(65_000)).toBe("1:05");
  });
});
