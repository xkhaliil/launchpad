/*
 * List prices per million tokens, in US dollars, to turn an eval's token
 * counts into the cost of one request. Checked on 17 December 2026:
 * - Groq: console.groq.com/docs/model/openai/gpt-oss-120b and …/gpt-oss-20b
 * - Cloudflare Workers AI: developers.cloudflare.com/workers-ai/platform/pricing
 *   (10,000 free neurons a day, then $0.011 per 1,000 neurons)
 * Launchpad runs on both providers' free tiers, so what it pays today is $0;
 * these are what the same requests cost once past the free limits.
 */

export type Price = { input: number; output: number };

export const PRICES: Record<string, Price> = {
  "groq:openai/gpt-oss-120b": { input: 0.33, output: 0.71 },
  "groq:openai/gpt-oss-20b": { input: 0.17, output: 0.36 },
  "cloudflare:@cf/openai/gpt-oss-120b": { input: 0.35, output: 0.75 },
  "cloudflare:@cf/openai/gpt-oss-20b": { input: 0.2, output: 0.3 },
};

/** Dollars for these tokens; null when the model has no listed price. */
export function costOf(
  provider: string,
  model: string,
  inputTokens: number,
  outputTokens: number,
): number | null {
  const price = PRICES[`${provider}:${model}`];
  if (!price) return null;
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}
