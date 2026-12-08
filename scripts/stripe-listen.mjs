// Sends Stripe's test-mode webhooks to the app running on this computer:
//   npm run stripe:listen          (the app on port 3000)
//   PORT=3100 npm run stripe:listen
// Needs the Stripe CLI (https://docs.stripe.com/stripe-cli) and a test key
// in .env.local. The CLI signs each event with its own whsec_ secret, which
// STRIPE_WEBHOOK_SECRET must hold: filled in here when it is empty.

import { execSync, spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { config } from "dotenv";

const ENV_FILE = ".env.local";
config({ path: ENV_FILE, quiet: true });

const key = process.env.STRIPE_SECRET_KEY?.trim() ?? "";
if (!/^(sk|rk)_test_/.test(key)) {
  console.error(
    `Put a Stripe test secret key (sk_test_…) in ${ENV_FILE} first.`,
  );
  process.exit(1);
}
// The CLI reads the key from here, so it never shows in the command line.
const env = { ...process.env, STRIPE_API_KEY: key };
const events = JSON.parse(
  readFileSync(
    new URL("../lib/server/stripe-events.json", import.meta.url),
    "utf8",
  ),
);
const port = process.env.PORT ?? "3000";
if (!/^\d+$/.test(port)) {
  console.error("PORT must be a number.");
  process.exit(1);
}

// Through a shell: on Windows the CLI is often a .cmd file (npm, scoop).
// Every part of these commands is fixed or checked above.
let secret = "";
try {
  secret = execSync("stripe listen --print-secret", {
    env,
    stdio: ["ignore", "pipe", "ignore"],
  })
    .toString()
    .trim();
} catch {
  // Handled below.
}
if (!secret.startsWith("whsec_")) {
  console.error(
    "The Stripe CLI did not answer. Is it installed? https://docs.stripe.com/stripe-cli",
  );
  process.exit(1);
}

const current = process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? "";
if (!current) {
  const text = readFileSync(ENV_FILE, "utf8");
  const line = `STRIPE_WEBHOOK_SECRET=${secret}`;
  writeFileSync(
    ENV_FILE,
    /^STRIPE_WEBHOOK_SECRET=.*$/m.test(text)
      ? text.replace(/^STRIPE_WEBHOOK_SECRET=.*$/m, line)
      : `${text.trimEnd()}\n${line}\n`,
  );
  console.log(
    `Saved the CLI's webhook secret in ${ENV_FILE}. Restart \`npm run dev\`.`,
  );
} else if (current !== secret) {
  console.warn(
    `STRIPE_WEBHOOK_SECRET in ${ENV_FILE} is not this CLI's secret, so the app will refuse its events.\n` +
      "Empty it and run this again to save the right one. (Production uses the secret of the dashboard's endpoint.)",
  );
}

const listen = spawn(
  `stripe listen --events ${events.join(",")} --forward-to localhost:${port}/api/stripe/webhook`,
  { env, stdio: "inherit", shell: true },
);
listen.on("exit", (code) => process.exit(code ?? 0));
