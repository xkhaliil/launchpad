import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { Anthropic as PostHogAnthropic } from "@posthog/ai/anthropic";
import { AiUnavailable, type ChatProvider, KeyRefused } from "./chat";
import {
  flushAiObservability,
  getAiObservabilityClient,
} from "./observability";

/*
 * Claude with the student's own key, through Anthropic's SDK.
 * - Thinking is adaptive (on by default on these models); `effort` sets how
 *   much: low for reading a job ad, medium for writing.
 * - JSON answers use structured outputs, so they match the shape exactly.
 * - When Claude declines a request, Opus and Sonnet re-run it on the model
 *   Anthropic recommends for that case (server-side fallback); Haiku has no
 *   fallback, so its refusal is reported.
 * - No temperature: these models reject sampling settings.
 */

const FALLBACK_BETA = "server-side-fallback-2026-07-01";

/** What went wrong, for the server log, from the SDK's typed errors. */
function describe(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError)
    return "the key was refused";
  if (error instanceof Anthropic.PermissionDeniedError) {
    return "the key cannot use this model";
  }
  if (error instanceof Anthropic.NotFoundError) return "model not found";
  if (error instanceof Anthropic.RateLimitError) {
    return "rate limited or out of credit";
  }
  if (error instanceof Anthropic.APIConnectionTimeoutError) return "timed out";
  if (error instanceof Anthropic.APIConnectionError) return "could not connect";
  if (error instanceof Anthropic.APIError) {
    return `HTTP ${error.status ?? "?"}`;
  }
  return error instanceof Error ? error.message : "failed";
}

export function anthropicProvider(apiKey: string, model: string): ChatProvider {
  const posthog = getAiObservabilityClient();
  const client = posthog
    ? new PostHogAnthropic({ apiKey, maxRetries: 1, posthog })
    : new Anthropic({ apiKey, maxRetries: 1 });
  const hasFallback = !model.startsWith("claude-haiku");

  return {
    name: "Claude",
    model: () => model,
    async send({
      system,
      user,
      size = "large",
      shape,
      timeoutMs = 120_000,
      observability,
    }) {
      try {
        const message = await client.beta.messages.parse(
          {
            model,
            max_tokens: 16_000,
            system,
            messages: [{ role: "user", content: user }],
            output_config: {
              effort: size === "small" ? "low" : "medium",
              ...(shape ? { format: betaZodOutputFormat(shape) } : {}),
            },
            ...(hasFallback
              ? { betas: [FALLBACK_BETA], fallbacks: "default" as const }
              : {}),
            ...(observability
              ? {
                  posthogDistinctId: observability.distinctId,
                  posthogTraceId: observability.traceId,
                  posthogProperties: {
                    $ai_session_id: observability.sessionId,
                  },
                }
              : {}),
          },
          { timeout: timeoutMs },
        );

        if (message.stop_reason === "refusal") {
          throw new AiUnavailable(
            `declined (${message.stop_details?.category ?? "no category"})`,
          );
        }
        if (message.stop_reason === "max_tokens") {
          throw new AiUnavailable("the answer was cut off");
        }
        if (shape) {
          if (message.parsed_output == null) {
            throw new AiUnavailable("the answer did not match the shape");
          }
          return JSON.stringify(message.parsed_output);
        }
        const text = message.content
          .flatMap((block) => (block.type === "text" ? [block.text] : []))
          .join("")
          .trim();
        if (!text) throw new AiUnavailable("empty answer");
        return text;
      } catch (error) {
        if (error instanceof AiUnavailable) throw error;
        if (
          error instanceof Anthropic.AuthenticationError ||
          error instanceof Anthropic.PermissionDeniedError
        ) {
          throw new KeyRefused();
        }
        throw new AiUnavailable(describe(error));
      } finally {
        if (observability) await flushAiObservability();
      }
    },
  };
}

/**
 * The models this key can use, from Anthropic's model list (a free call).
 * Throws AiUnavailable with a plain reason when the key is refused.
 */
export async function anthropicModels(apiKey: string): Promise<string[]> {
  const client = new Anthropic({ apiKey, maxRetries: 0, timeout: 15_000 });
  try {
    const ids: string[] = [];
    for await (const model of client.models.list({ limit: 100 })) {
      ids.push(model.id);
    }
    return ids;
  } catch (error) {
    if (
      error instanceof Anthropic.AuthenticationError ||
      error instanceof Anthropic.PermissionDeniedError
    ) {
      throw new KeyRefused();
    }
    throw new AiUnavailable(describe(error));
  }
}
