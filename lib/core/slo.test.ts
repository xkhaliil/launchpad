import { describe, expect, it } from "vitest";
import { formatMs, judge, percentile, type Slo, SLOS, statsOf } from "./slo";

const slo: Slo = SLOS.find((item) => item.route === "state.load")!;

describe("percentile", () => {
  it("uses the nearest rank, whatever the order", () => {
    const values = [50, 10, 40, 20, 30, 60, 70, 80, 90, 100];
    expect(percentile(values, 50)).toBe(50);
    expect(percentile(values, 95)).toBe(100);
    expect(percentile(values, 10)).toBe(10);
    expect(percentile([7], 95)).toBe(7);
    expect(percentile([], 95)).toBeNull();
  });

  it("finds the p95 of a long tail", () => {
    const values = [
      ...Array.from({ length: 95 }, () => 200),
      ...Array.from({ length: 5 }, () => 5_000),
    ];
    expect(percentile(values, 95)).toBe(200);
    expect(percentile(values, 96)).toBe(5_000);
  });
});

describe("judge", () => {
  it("has no verdict without requests", () => {
    expect(judge(slo, statsOf([])).status).toBe("no data");
  });

  it("meets the objective when fast and reliable", () => {
    const samples = Array.from({ length: 1000 }, (_, index) => ({
      durationMs: 100 + (index % 50),
      ok: index !== 3,
    }));
    const result = judge(slo, statsOf(samples));
    expect(result.status).toBe("meeting");
    expect(result.successRate).toBeCloseTo(99.9);
    // 1 failure of the 5 allowed: 80% of the budget left.
    expect(result.budgetLeft).toBeCloseTo(80);
  });

  it("misses it when the p95 is too slow", () => {
    const samples = Array.from({ length: 100 }, (_, index) => ({
      durationMs: index < 90 ? 300 : 2_500,
      ok: true,
    }));
    const result = judge(slo, statsOf(samples));
    expect(result.meetsLatency).toBe(false);
    expect(result.status).toBe("missing");
  });

  it("misses it when too many requests fail, with no budget left", () => {
    const samples = Array.from({ length: 100 }, (_, index) => ({
      durationMs: 100,
      ok: index >= 5,
    }));
    const result = judge(slo, statsOf(samples));
    expect(result.meetsSuccess).toBe(false);
    expect(result.budgetLeft).toBe(0);
  });
});

describe("formatMs", () => {
  it("shows milliseconds or seconds", () => {
    expect(formatMs(820)).toBe("820 ms");
    expect(formatMs(4_240)).toBe("4.2 s");
    expect(formatMs(null)).toBe("–");
  });
});
