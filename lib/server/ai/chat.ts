import type { ZodType } from "zod";
import {
  captureManualGeneration,
  type AiObservabilityContext,
} from "./observability";

/*
 * Talking to AI providers (plan.md, section 6.0). A provider is an object
 * that sends one request and returns the answer's text; `chat` tries a list
 * of them in order and hands over when one fails.
 *
 * Launchpad's own free providers, whose terms forbid training on what we
 * send (see section 8):
 * - Groq: its services agreement (section 4.2) does not permit using inputs
 *   or outputs for training. Fast; small free limits (8K tokens a minute).
 * - Cloudflare Workers AI: "does not use Customer Content … to train AI
 *   models". 10,000 free neurons a day.
 * A student can instead use their own key: OpenAI and Gemini (below, same
 * OpenAI-style API) or Claude (anthropic.ts, Anthropic's SDK).
 *
 * This file imports nothing at runtime, so `npm run ai:check` can load it
 * directly with Node.
 */

export type ModelSize = "large" | "small";

export type ChatRequest = {
  system: string;
  user: string;
  /** "small": a quick reading task (a job ad), "large": writing. */
  size?: ModelSize;
  /** The answer is one JSON object of this shape. */
  shape?: ZodType;
  maxTokens?: number;
  timeoutMs?: number;
  observability?: AiObservabilityContext;
};

export type ChatProvider = {
  /** "Groq", "Claude", … */
  name: string;
  model: (size: ModelSize) => string;
  /** The answer's text. Throws when there is none. */
  send: (request: ChatRequest) => Promise<string>;
};

/** No provider answered. The message lists why, for the server log. */
export class AiUnavailable extends Error {
  /** Every provider refused its key: the student should check theirs. */
  keyRefused: boolean;
  constructor(message: string, keyRefused = false) {
    super(message);
    this.keyRefused = keyRefused;
  }
}

/** The provider said the key is wrong or not allowed. */
export class KeyRefused extends AiUnavailable {
  constructor() {
    super("the key was refused", true);
  }
}

export type ChatResult = { text: string; source: string };

async function errorDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as
      | {
          error?: { message?: string } | string;
          errors?: { message?: string }[];
        }
      | [{ error?: { message?: string } }];
    const first = Array.isArray(body) ? body[0] : body;
    const message =
      typeof first.error === "string"
        ? first.error
        : (first.error?.message ??
          ("errors" in first ? first.errors?.[0]?.message : undefined));
    return message ? ` (${message.slice(0, 160)})` : "";
  } catch {
    return "";
  }
}

/** A provider behind the OpenAI-style chat completions API. */
export function openAiStyle(options: {
  name: string;
  url: string;
  key: string;
  models: Record<ModelSize, string>;
  provider: string;
  /** Fields only this provider understands. */
  extra: (
    request: Required<Pick<ChatRequest, "size" | "maxTokens">> & {
      json: boolean;
    },
  ) => object;
}): ChatProvider {
  return {
    name: options.name,
    model: (size) => options.models[size],
    async send({
      system,
      user,
      size = "large",
      shape,
      maxTokens = 2000,
      timeoutMs = 60_000,
      observability,
    }) {
      const startedAt = Date.now();
      const response = await fetch(options.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${options.key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: options.models[size],
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          ...options.extra({ size, maxTokens, json: !!shape }),
        }),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
      if (response.status === 401 || response.status === 403) {
        throw new KeyRefused();
      }
      if (!response.ok) {
        // 413/429: over the limits; 5xx: down.
        throw new AiUnavailable(
          `HTTP ${response.status}${await errorDetail(response)}`,
        );
      }
      const body = (await response.json()) as {
        choices?: { message?: { content?: unknown }; finish_reason?: string }[];
        usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
      };
      const choice = body.choices?.[0];
      const text = choice?.message?.content;
      if (typeof text !== "string" || text.trim() === "") {
        throw new AiUnavailable(
          `empty answer (${choice?.finish_reason ?? "no reason"})`,
        );
      }
      const answer = text.trim();
      await captureManualGeneration(observability, {
        model: options.models[size],
        provider: options.provider,
        input: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        output: answer,
        inputTokens:
          typeof body.usage?.prompt_tokens === "number"
            ? body.usage.prompt_tokens
            : undefined,
        outputTokens:
          typeof body.usage?.completion_tokens === "number"
            ? body.usage.completion_tokens
            : undefined,
        latency: (Date.now() - startedAt) / 1000,
        maxTokens,
        stopReason: choice?.finish_reason,
      });
      return answer;
    },
  };
}

/* ------------------------------------------------- Launchpad's free AI --- */

/** The free providers set up on this server, in the order they are tried. */
export function launchpadProviders(): ChatProvider[] {
  const providers: ChatProvider[] = [];

  const groq = process.env.GROQ_API_KEY?.trim();
  if (groq) {
    providers.push(
      openAiStyle({
        name: "Groq",
        url: "https://api.groq.com/openai/v1/chat/completions",
        key: groq,
        models: { large: "openai/gpt-oss-120b", small: "openai/gpt-oss-20b" },
        provider: "groq",
        extra: ({ json, maxTokens }) => ({
          temperature: 0.4,
          max_completion_tokens: maxTokens,
          // Short thinking keeps answers fast and inside the free limits.
          reasoning_effort: "low",
          include_reasoning: false,
          ...(json ? { response_format: { type: "json_object" } } : {}),
        }),
      }),
    );
  }

  const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const token = process.env.CLOUDFLARE_AI_TOKEN?.trim();
  if (account && token) {
    providers.push(
      openAiStyle({
        name: "Cloudflare Workers AI",
        url: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/ai/v1/chat/completions`,
        key: token,
        models: {
          large: "@cf/openai/gpt-oss-120b",
          small: "@cf/openai/gpt-oss-20b",
        },
        provider: "cloudflare",
        // Its default answer length is 256 tokens: always say how many.
        extra: ({ maxTokens }) => ({ temperature: 0.4, max_tokens: maxTokens }),
      }),
    );
  }

  return providers;
}

/** Launchpad's free providers, for the Settings screen. Null: none. */
export function launchpadDescription(): string | null {
  const names = launchpadProviders().map((provider) => provider.name);
  if (names.length === 0) return null;
  return names.length === 1 ? names[0] : `${names[0]}, then ${names[1]}`;
}

/* ------------------------------------------- the student's own key --- */

/**
 * OpenAI with the student's key. Its reasoning models take no temperature;
 * the token limit covers their thinking too, so it is generous.
 */
export function openAiProvider(key: string, model: string): ChatProvider {
  return openAiStyle({
    name: "OpenAI",
    url: "https://api.openai.com/v1/chat/completions",
    key,
    models: { large: model, small: model },
    provider: "openai",
    extra: ({ size }) => ({
      max_completion_tokens: 16_000,
      reasoning_effort: size === "small" ? "low" : "medium",
    }),
  });
}

/** Gemini with the student's key, through Google's OpenAI-style endpoint. */
export function geminiProvider(key: string, model: string): ChatProvider {
  return openAiStyle({
    name: "Gemini",
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    key,
    models: { large: model, small: model },
    provider: "gemini",
    extra: ({ size }) => ({
      max_tokens: 16_000,
      reasoning_effort: size === "small" ? "low" : "medium",
    }),
  });
}

/* ---------------------------------------------------------------- chat --- */

/**
 * Tries the providers in order. A busy, over-limit or failing one hands
 * over to the next; when none answers, AiUnavailable says why.
 */
export async function chat(
  request: ChatRequest,
  providers: ChatProvider[],
): Promise<ChatResult> {
  if (providers.length === 0) {
    throw new AiUnavailable("No AI provider is set up.");
  }
  const failures: string[] = [];
  let allRefused = true;
  for (const provider of providers) {
    try {
      const text = await provider.send(request);
      return {
        text,
        source: `${provider.name} · ${provider.model(request.size ?? "large")}`,
      };
    } catch (error) {
      if (!(error instanceof AiUnavailable && error.keyRefused)) {
        allRefused = false;
      }
      failures.push(
        `${provider.name}: ${error instanceof Error ? error.message : "failed"}`,
      );
    }
  }
  throw new AiUnavailable(failures.join("; "), allRefused);
}

/**
 * One JSON object out of an answer, tolerating code fences or a sentence
 * around it.
 */
export function parseJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON object.");
  return JSON.parse(text.slice(start, end + 1));
}
