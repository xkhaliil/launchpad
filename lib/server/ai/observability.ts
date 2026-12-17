import { randomUUID } from "node:crypto";
import { PostHog } from "posthog-node";

/** What one generation used: for the evals' cost per request. */
export type AiUsage = {
  model: string;
  provider: string;
  inputTokens?: number;
  outputTokens?: number;
  /** Seconds. */
  latency: number;
};

export type AiObservabilityContext = {
  distinctId: string;
  traceId: string;
  // Launchpad generation tasks are one-shot requests, not multi-turn chats.
  sessionId: null;
  /** Hears every generation's usage (the evals count tokens with it). */
  onUsage?: (usage: AiUsage) => void;
  /** False: nothing goes to PostHog (the evals are not students). */
  capture?: boolean;
};

type ManualGeneration = {
  model: string;
  provider: string;
  input: { role: "system" | "user"; content: string }[];
  output: string;
  inputTokens?: number;
  outputTokens?: number;
  latency: number;
  maxTokens: number;
  stopReason?: string;
};

let posthogClient: PostHog | null | undefined;

function warnForMissingConfiguration(variable: string) {
  if (process.env.NODE_ENV !== "production") {
    console.warn(
      `${variable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${variable} is configured`,
    );
  }
}

export function getAiObservabilityClient(): PostHog | null {
  if (posthogClient !== undefined) return posthogClient;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();
  if (!token) {
    warnForMissingConfiguration("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN");
    posthogClient = null;
    return posthogClient;
  }
  if (!host) {
    warnForMissingConfiguration("NEXT_PUBLIC_POSTHOG_HOST");
    posthogClient = null;
    return posthogClient;
  }

  posthogClient = new PostHog(token, {
    host,
    // Students' texts (profile facts, CVs, letters) never go to analytics:
    // only how the AI did (model, speed, tokens).
    privacyMode: true,
    enableExceptionAutocapture: false,
    flushAt: 1,
    flushInterval: 0,
    requestTimeout: 2_000,
    captureAiRequestTimeoutMs: 2_000,
    fetchRetryCount: 0,
  });
  return posthogClient;
}

export function startAiTurn(distinctId: string): AiObservabilityContext {
  return { distinctId, traceId: randomUUID(), sessionId: null };
}

/**
 * The raw OpenAI-compatible clients have no compatible PostHog wrapper.
 * Capture only after a successful response, and never let delivery affect it.
 */
export async function captureManualGeneration(
  context: AiObservabilityContext | undefined,
  generation: ManualGeneration,
) {
  if (!context) return;
  context.onUsage?.({
    model: generation.model,
    provider: generation.provider,
    inputTokens: generation.inputTokens,
    outputTokens: generation.outputTokens,
    latency: generation.latency,
  });
  if (context.capture === false) return;
  const posthog = getAiObservabilityClient();
  if (!posthog) return;

  try {
    posthog.captureAi({
      distinctId: context.distinctId,
      event: "$ai_generation",
      properties: {
        $ai_trace_id: context.traceId,
        $ai_session_id: context.sessionId,
        $ai_span_id: randomUUID(),
        $ai_span_name: "chat_completion",
        $ai_model: generation.model,
        $ai_provider: generation.provider,
        // The prompt and the answer stay out: they hold students' data.
        ...(generation.inputTokens === undefined
          ? {}
          : { $ai_input_tokens: generation.inputTokens }),
        ...(generation.outputTokens === undefined
          ? {}
          : { $ai_output_tokens: generation.outputTokens }),
        $ai_latency: generation.latency,
        $ai_max_tokens: generation.maxTokens,
        ...(generation.stopReason
          ? { $ai_stop_reason: generation.stopReason }
          : {}),
      },
    });
    await posthog.flush().catch(() => {});
  } catch {
    // AI delivery is observational and must not change a successful draft.
  }
}

export async function flushAiObservability() {
  const posthog = getAiObservabilityClient();
  if (posthog) await posthog.flush().catch(() => {});
}
