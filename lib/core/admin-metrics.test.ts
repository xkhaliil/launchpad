import { describe, expect, it } from "vitest";
import {
  bucketScores,
  change,
  describeBrowser,
  fillDays,
  formatBytes,
  percent,
  relativeTime,
  toCsv,
} from "./admin-metrics";

const NOW = new Date("2026-12-09T15:00:00Z");

describe("admin figures", () => {
  it("fills the days nothing happened", () => {
    expect(
      fillDays(
        [
          { day: "2026-12-07", count: 2 },
          { day: new Date("2026-12-09T00:00:00Z"), count: 5 },
        ],
        4,
        NOW,
      ),
    ).toEqual([
      { day: "2026-12-06", count: 0 },
      { day: "2026-12-07", count: 2 },
      { day: "2026-12-08", count: 0 },
      { day: "2026-12-09", count: 5 },
    ]);
  });

  it("groups scores in fifths and compares periods", () => {
    expect(bucketScores([0, 19, 20, 55, 80, 100]).map((b) => b.count)).toEqual([
      2, 1, 1, 0, 2,
    ]);
    expect(percent(1, 3)).toBe(33);
    expect(percent(5, 0)).toBe(0);
    expect(change(15, 10)).toBe(50);
    expect(change(5, 10)).toBe(-50);
    expect(change(3, 0)).toBeNull();
    expect(change(0, 0)).toBe(0);
  });

  it("says when, in words", () => {
    const ago = (ms: number) => new Date(NOW.getTime() - ms);
    expect(relativeTime(null, NOW)).toBe("Never");
    expect(relativeTime(ago(20_000), NOW)).toBe("just now");
    expect(relativeTime(ago(5 * 60_000), NOW)).toBe("5 min ago");
    expect(relativeTime(ago(3 * 3_600_000), NOW)).toBe("3 h ago");
    expect(relativeTime(ago(30 * 3_600_000), NOW)).toBe("yesterday");
    expect(relativeTime(ago(4 * 86_400_000), NOW)).toBe("4 days ago");
    expect(relativeTime(new Date("2026-11-12T10:00:00Z"), NOW)).toBe("12 Nov");
    expect(relativeTime(new Date("2025-11-12T10:00:00Z"), NOW)).toBe(
      "12 Nov 2025",
    );
  });

  it("names browsers and sizes", () => {
    expect(
      describeBrowser(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      ),
    ).toBe("Chrome on Windows");
    expect(
      describeBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      ),
    ).toBe("Safari on iOS");
    expect(describeBrowser("curl/8.4.0")).toBe("curl");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(25 * 1024 * 1024)).toBe("25 MB");
  });

  it("writes CSV that spreadsheets cannot run as formulas", () => {
    expect(
      toCsv([
        ["Name", "Note"],
        ["Ada, Countess", 'She said "hi"'],
        ["=HYPERLINK(1)", "+1"],
        [null, true],
      ]),
    ).toBe(
      'Name,Note\r\n"Ada, Countess","She said ""hi"""\r\n\'=HYPERLINK(1),\'+1\r\n,true\r\n',
    );
  });
});
