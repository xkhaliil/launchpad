import { mkdirSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TEMPLATES } from "@/lib/ai/mock";
import { percentile } from "@/lib/core/slo";
import { launchpadProviders } from "@/lib/server/ai/chat";
import type {
  AiObservabilityContext,
  AiUsage,
} from "@/lib/server/ai/observability";
import { draftLetter, readJobAd, writeLinkedin } from "@/lib/server/ai/writer";
import { CASES, type EvalCase } from "./cases";
import { type Check, gradeJobAd, gradeLetter, gradeLinkedin } from "./grade";
import { costOf } from "./pricing";

/*
 * `npm run evals`: runs every case against Launchpad's free AI (Groq, then
 * Cloudflare), grades it, and writes evals/results/latest.json and
 * evals/RESULTS.md. Real requests: it needs GROQ_API_KEY and/or the
 * Cloudflare variables in .env.local, and never runs with `npm test`.
 */

/** The share of cases that must pass. */
const PASS_TARGET = 0.8;
/** Between cases, to stay under Groq's free 8K tokens a minute. */
const PAUSE_MS = Number(process.env.EVAL_PAUSE_MS ?? 8_000);

type CaseResult = {
  id: string;
  task: EvalCase["task"];
  about: string;
  pass: boolean;
  checks: Check[];
  source: string;
  calls: number;
  inputTokens: number;
  outputTokens: number;
  seconds: number;
  costUsd: number | null;
  output: string;
};

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function runCase(item: EvalCase): Promise<CaseResult> {
  const providers = launchpadProviders();
  const usage: AiUsage[] = [];
  const observability: AiObservabilityContext = {
    distinctId: "evals",
    traceId: `eval-${item.id}`,
    sessionId: null,
    capture: false,
    onUsage: (entry) => usage.push(entry),
  };
  const started = performance.now();
  let checks: Check[];
  let source = "";
  let output = "";
  try {
    if (item.task === "job-ad") {
      const drafted = await readJobAd(item.text, providers, observability);
      source = drafted.source;
      output = JSON.stringify(drafted.value);
      checks = [
        {
          name: "read by the AI",
          pass: !drafted.fellBack && drafted.source !== TEMPLATES,
        },
        ...gradeJobAd(drafted.value, item.expect),
      ];
    } else if (item.task === "letter") {
      const drafted = await draftLetter(
        item.profile,
        item.job,
        providers,
        observability,
      );
      source = drafted.source;
      output = drafted.value;
      checks = gradeLetter(
        drafted.value,
        item.profile,
        item.job,
        !drafted.fellBack && drafted.source !== TEMPLATES,
      );
    } else {
      const texts = await writeLinkedin(item.profile, providers, observability);
      source = texts.source;
      output = JSON.stringify({ headline: texts.headline, about: texts.about });
      checks = gradeLinkedin(texts, item.profile);
    }
  } catch (error) {
    checks = [
      {
        name: "answered",
        pass: false,
        detail: error instanceof Error ? error.message : String(error),
      },
    ];
  }

  const inputTokens = usage.reduce((sum, u) => sum + (u.inputTokens ?? 0), 0);
  const outputTokens = usage.reduce((sum, u) => sum + (u.outputTokens ?? 0), 0);
  const costs = usage.map((u) =>
    costOf(u.provider, u.model, u.inputTokens ?? 0, u.outputTokens ?? 0),
  );
  return {
    id: item.id,
    task: item.task,
    about: item.about,
    pass: checks.every((check) => check.pass),
    checks,
    source,
    calls: usage.length,
    inputTokens,
    outputTokens,
    seconds: (performance.now() - started) / 1000,
    costUsd: costs.some((cost) => cost === null)
      ? null
      : costs.reduce<number>((sum, cost) => sum + (cost ?? 0), 0),
    output: output.slice(0, 600),
  };
}

function summary(results: CaseResult[]) {
  const passed = results.filter((result) => result.pass).length;
  const tasks = [...new Set(results.map((result) => result.task))];
  const priced = results.filter((result) => result.costUsd !== null);
  const average = (values: number[]) =>
    values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  return {
    ranAt: new Date().toISOString(),
    passed,
    total: results.length,
    passRate: passed / results.length,
    target: PASS_TARGET,
    byTask: Object.fromEntries(
      tasks.map((task) => {
        const of = results.filter((result) => result.task === task);
        return [
          task,
          {
            passed: of.filter((result) => result.pass).length,
            total: of.length,
            averageCostUsd: average(
              of.flatMap((r) => (r.costUsd === null ? [] : [r.costUsd])),
            ),
            averageTokens: average(
              of.map((r) => r.inputTokens + r.outputTokens),
            ),
          },
        ];
      }),
    ),
    averageCostUsd: average(priced.map((result) => result.costUsd!)),
    latencySeconds: {
      p50: percentile(
        results.map((result) => result.seconds),
        50,
      ),
      p95: percentile(
        results.map((result) => result.seconds),
        95,
      ),
    },
    sources: [...new Set(results.map((result) => result.source))],
  };
}

function markdown(totals: ReturnType<typeof summary>, results: CaseResult[]) {
  const dollars = (value: number | null) =>
    value === null ? "–" : `$${value.toFixed(5)}`;
  const lines = [
    "# AI eval results",
    "",
    `Run ${totals.ranAt.slice(0, 16).replace("T", " ")} UTC with \`npm run evals\`. Models: ${totals.sources.join(", ")}.`,
    "",
    `**Pass rate: ${totals.passed}/${totals.total} (${Math.round(totals.passRate * 100)}%)**, target ${Math.round(PASS_TARGET * 100)}%.`,
    "",
    `Cost of one request at list price: ${dollars(totals.averageCostUsd)} on average (Launchpad pays $0 on the free tiers). Latency per request: p50 ${totals.latencySeconds.p50?.toFixed(1)} s, p95 ${totals.latencySeconds.p95?.toFixed(1)} s.`,
    "",
    "| Task | Passed | Avg tokens | Avg cost |",
    "|---|---|---|---|",
    ...Object.entries(totals.byTask).map(
      ([task, row]) =>
        `| ${task} | ${row.passed}/${row.total} | ${Math.round(row.averageTokens ?? 0)} | ${dollars(row.averageCostUsd)} |`,
    ),
    "",
    "| Case | What it tests | Result | Failed checks | Seconds | Cost |",
    "|---|---|---|---|---|---|",
    ...results.map(
      (result) =>
        `| ${result.id} | ${result.about} | ${result.pass ? "pass" : "**fail**"} | ${
          result.checks
            .filter((check) => !check.pass)
            .map(
              (check) =>
                `${check.name}${check.detail ? `: ${check.detail}` : ""}`,
            )
            .join("; ")
            .replace(/\|/g, "/") || "–"
        } | ${result.seconds.toFixed(1)} | ${dollars(result.costUsd)} |`,
    ),
    "",
  ];
  return lines.join("\n");
}

describe("AI writer evals", () => {
  const ready = launchpadProviders().length > 0;

  it.skipIf(!ready)(
    `passes at least ${PASS_TARGET * 100}% of the cases`,
    async () => {
      const results: CaseResult[] = [];
      for (const [index, item] of CASES.entries()) {
        if (index > 0) await sleep(PAUSE_MS);
        const result = await runCase(item);
        results.push(result);
        console.log(
          `${result.pass ? "PASS" : "FAIL"} ${result.id} ${result.seconds.toFixed(1)}s ${result.source}`,
        );
      }
      const totals = summary(results);
      mkdirSync("evals/results", { recursive: true });
      writeFileSync(
        "evals/results/latest.json",
        `${JSON.stringify({ ...totals, cases: results }, null, 2)}\n`,
      );
      writeFileSync("evals/RESULTS.md", markdown(totals, results));
      console.log(
        `Pass rate ${totals.passed}/${totals.total}; average cost $${totals.averageCostUsd?.toFixed(5)}`,
      );
      expect(totals.passRate).toBeGreaterThanOrEqual(PASS_TARGET);
    },
  );
});
