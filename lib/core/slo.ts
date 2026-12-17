/*
 * Service level objectives: how fast and how reliably the parts students
 * wait on must answer. The server records each timed request
 * (lib/server/timing.ts, table request_metrics); the admin System page
 * compares the last SLO_WINDOW_DAYS days with these targets.
 */

export type SloRoute = "state.load" | "state.save" | "ai.draft";

export type Slo = {
  route: SloRoute;
  label: string;
  description: string;
  /** 95 in 100 requests answer within this. */
  p95Ms: number;
  /** Share of requests that must succeed, in percent. */
  successTarget: number;
};

export const SLOS: Slo[] = [
  {
    route: "state.load",
    label: "Open the app",
    description: "GET /api/state: the student's data for every screen",
    p95Ms: 1_000,
    successTarget: 99.5,
  },
  {
    route: "state.save",
    label: "Save a change",
    description: "The saveAppState action, after every edit",
    p95Ms: 1_000,
    successTarget: 99.5,
  },
  {
    route: "ai.draft",
    label: "AI drafts",
    description: "Reading a CV or job ad, writing a letter or LinkedIn texts",
    p95Ms: 20_000,
    successTarget: 98,
  },
];

export const SLO_WINDOW_DAYS = 7;

/** Nearest-rank percentile of `values` (any order); null when empty. */
export function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1];
}

export type RouteStats = {
  requests: number;
  succeeded: number;
  p50: number | null;
  p95: number | null;
};

/** The same numbers from raw samples (tests and the eval report). */
export function statsOf(samples: { durationMs: number; ok: boolean }[]) {
  const durations = samples.map((sample) => sample.durationMs);
  return {
    requests: samples.length,
    succeeded: samples.filter((sample) => sample.ok).length,
    p50: percentile(durations, 50),
    p95: percentile(durations, 95),
  } satisfies RouteStats;
}

export type SloStatus = {
  requests: number;
  p50: number | null;
  p95: number | null;
  /** Percent of requests that succeeded; null without requests. */
  successRate: number | null;
  meetsLatency: boolean | null;
  meetsSuccess: boolean | null;
  /** Share of the error budget still unspent, 0 to 100. */
  budgetLeft: number | null;
  status: "no data" | "meeting" | "missing";
};

/** Whether a route keeps its objective. */
export function judge(slo: Slo, stats: RouteStats): SloStatus {
  if (stats.requests === 0) {
    return {
      requests: 0,
      p50: null,
      p95: null,
      successRate: null,
      meetsLatency: null,
      meetsSuccess: null,
      budgetLeft: null,
      status: "no data",
    };
  }
  const failed = stats.requests - stats.succeeded;
  const successRate = (stats.succeeded / stats.requests) * 100;
  const allowedFailures = stats.requests * (1 - slo.successTarget / 100);
  const budgetLeft =
    allowedFailures > 0
      ? Math.max(0, Math.min(100, (1 - failed / allowedFailures) * 100))
      : failed === 0
        ? 100
        : 0;
  const meetsLatency = stats.p95 !== null && stats.p95 <= slo.p95Ms;
  const meetsSuccess = successRate >= slo.successTarget;
  return {
    requests: stats.requests,
    p50: stats.p50,
    p95: stats.p95,
    successRate,
    meetsLatency,
    meetsSuccess,
    budgetLeft,
    status: meetsLatency && meetsSuccess ? "meeting" : "missing",
  };
}

/** "820 ms" or "4.2 s". */
export function formatMs(ms: number | null): string {
  if (ms === null) return "–";
  return ms < 1_000 ? `${Math.round(ms)} ms` : `${(ms / 1_000).toFixed(1)} s`;
}
