import { after } from "next/server";
import type { SloRoute } from "@/lib/core/slo";
import { db } from "./db";

/*
 * Request timings for the service level objectives (lib/core/slo.ts). The
 * row is written after the answer has been sent, so timing never slows a
 * student down, and a failure to write it is only logged.
 */

const KEEP_DAYS = 30;
const DAY = 86_400_000;

let warned = false;

async function write(route: SloRoute, durationMs: number, ok: boolean) {
  try {
    const prisma = db();
    await prisma.requestMetric.create({
      data: { route, durationMs: Math.max(0, Math.round(durationMs)), ok },
    });
    // Now and then, forget what is older than the window anyone looks at.
    if (Math.random() < 0.01) {
      await prisma.requestMetric.deleteMany({
        where: { createdAt: { lt: new Date(Date.now() - KEEP_DAYS * DAY) } },
      });
    }
  } catch (error) {
    if (!warned) {
      warned = true;
      console.warn(
        "Request timing not saved (is the request_metrics migration applied?)",
        error instanceof Error ? error.message : error,
      );
    }
  }
}

/** Records one request's duration once the answer is on its way. */
export function recordTiming(route: SloRoute, durationMs: number, ok: boolean) {
  try {
    after(() => write(route, durationMs, ok));
  } catch {
    // Outside a request (scripts, tests): write straight away.
    void write(route, durationMs, ok);
  }
}

/** A timer started now; `stop` records it. */
export function startTimer(route: SloRoute) {
  const started = performance.now();
  return {
    stop(ok: boolean) {
      recordTiming(route, performance.now() - started, ok);
    },
  };
}
