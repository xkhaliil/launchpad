// Checks Launchpad's own AI keys in .env.local (Groq, Cloudflare): one tiny
// request to each provider, and one in JSON mode, with no student data.
// Students' own keys are checked when they save them in Settings.
//   npm run ai:check

import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
// Node runs the TypeScript file directly (it only strips the types).
const { chat, launchpadProviders, parseJsonObject } =
  await import("../lib/server/ai/chat.ts");

const providers = launchpadProviders();
if (providers.length === 0) {
  console.log(
    "No AI keys are set (GROQ_API_KEY, or CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_TOKEN).",
  );
  console.log("Drafts will come from templates unless a student adds a key.");
  process.exit(1);
}

// A JSON shape for the JSON-mode check (only its presence matters here).
const shape = { parse: (value) => value };

let working = 0;
for (const provider of providers) {
  const started = Date.now();
  try {
    // One provider at a time, so the chain cannot hand over to another.
    const text = await chat(
      {
        system: "You are a test. Follow the instruction exactly.",
        user: "Reply with the single word OK.",
        maxTokens: 400,
        timeoutMs: 30_000,
      },
      [provider],
    );
    const json = await chat(
      {
        system: "You are a test. Reply with JSON only.",
        user: 'Reply with this JSON object: {"ok": true}',
        shape,
        size: "small",
        maxTokens: 400,
        timeoutMs: 30_000,
      },
      [provider],
    );
    if (parseJsonObject(json.text)?.ok !== true) {
      throw new Error(`JSON mode answered: ${json.text.slice(0, 80)}`);
    }
    working++;
    console.log(
      `${provider.name}: works (${text.source}, answered "${text.text.slice(0, 20)}", ${((Date.now() - started) / 1000).toFixed(1)} s)`,
    );
  } catch (error) {
    console.log(
      `${provider.name}: FAILED: ${error instanceof Error ? error.message : error}`,
    );
  }
}
console.log(
  working > 0
    ? "Restart `npm run dev` if it was running, so it reads the keys."
    : "No AI provider works yet: drafts will come from templates.",
);
process.exit(working > 0 ? 0 : 1);
