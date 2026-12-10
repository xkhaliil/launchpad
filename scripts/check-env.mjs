// Checks the environment variables at the start of a Vercel build
// (package.json, "build"), so a production deploy with a missing or wrong
// value stops with a list of what to fix instead of going live and failing
// on the first request. Preview builds only warn. Local builds and CI are
// not checked. Only names are printed, never values.

const env = (name) => process.env[name]?.trim() ?? "";

if (process.env.VERCEL !== "1") process.exit(0);

const production = process.env.VERCEL_ENV === "production";
const errors = [];
const warnings = [];
const notes = [];

const parse = (value) => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

// Sign-in, data and files: nothing works without these.
for (const name of [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "DATABASE_URL",
  "TOKEN_ENCRYPTION_KEY",
]) {
  if (!env(name)) errors.push(`${name} is not set.`);
}

// A secret under a NEXT_PUBLIC_ name is sent to every browser.
for (const [name, value] of Object.entries(process.env)) {
  if (!name.startsWith("NEXT_PUBLIC_") || !value) continue;
  if (/sb_secret_|sk_(live|test)_|whsec_|rk_(live|test)_/.test(value)) {
    errors.push(
      `${name} holds a secret key: browsers can read NEXT_PUBLIC_ values.`,
    );
  }
}

const database = env("DATABASE_URL");
if (database) {
  const url = parse(database);
  if (!url || !/^postgres(ql)?:$/.test(url.protocol)) {
    errors.push("DATABASE_URL is not a postgres:// address.");
  } else if (url.port !== "6543") {
    warnings.push(
      "DATABASE_URL should be Supabase's transaction pooler (port 6543): every function instance opens its own connections.",
    );
  }
}

const key = env("TOKEN_ENCRYPTION_KEY");
if (key && Buffer.from(key, "base64").length !== 32) {
  errors.push("TOKEN_ENCRYPTION_KEY must be 32 bytes, base64-encoded.");
}

const appUrl = env("NEXT_PUBLIC_APP_URL");
if (appUrl) {
  const url = parse(appUrl);
  if (
    !url ||
    url.protocol !== "https:" ||
    /^(localhost|127\.)/.test(url.hostname)
  ) {
    (production ? errors : warnings).push(
      "NEXT_PUBLIC_APP_URL must be this site's https:// address (it points elsewhere, such as localhost).",
    );
  }
} else {
  notes.push(
    "NEXT_PUBLIC_APP_URL is not set: links use the project's vercel.app domain. Set it when you add your own domain.",
  );
}

if (env("LAUNCHPAD_DEV_USER_ID")) {
  warnings.push(
    "LAUNCHPAD_DEV_USER_ID is for local development only: remove it here (it is ignored).",
  );
}

if (env("STRIPE_SECRET_KEY") && !env("STRIPE_WEBHOOK_SECRET")) {
  warnings.push(
    "STRIPE_WEBHOOK_SECRET is not set: checkout works, but Pro is never switched on. Add the webhook endpoint in Stripe.",
  );
}
if (env("STRIPE_SECRET_KEY").startsWith("sk_test_")) {
  notes.push("Stripe is in test mode: payments are not real.");
}

if (env("RESEND_API_KEY") && !env("EMAIL_FROM")) {
  warnings.push("EMAIL_FROM is not set: emails cannot be sent.");
}
if (/@resend\.dev/.test(env("EMAIL_FROM"))) {
  warnings.push(
    "EMAIL_FROM is Resend's test sender: it only delivers to your own Resend address. Verify a domain in Resend.",
  );
}

if (
  !env("GROQ_API_KEY") &&
  !(env("CLOUDFLARE_ACCOUNT_ID") && env("CLOUDFLARE_AI_TOKEN"))
) {
  notes.push("No AI keys: drafts come from templates.");
}

// Who runs the site, for /privacy and /terms (GDPR asks for it).
if (!env("LEGAL_NAME") || !env("CONTACT_EMAIL")) {
  warnings.push(
    "LEGAL_NAME and CONTACT_EMAIL are not both set: the privacy policy and terms name no one to contact.",
  );
}

// The admin panel: all three or none.
const admin = ["ADMIN_EMAIL", "ADMIN_PASSWORD_HASH", "ADMIN_SESSION_SECRET"];
const adminSet = admin.filter((name) => env(name));
if (adminSet.length === 0) {
  notes.push("The admin panel is closed (no ADMIN_ variables).");
} else if (adminSet.length < admin.length) {
  warnings.push(
    `The admin panel stays closed: ${admin.filter((name) => !env(name)).join(" and ")} missing.`,
  );
} else if (!env("ADMIN_PASSWORD_HASH").startsWith("scrypt:")) {
  errors.push(
    "ADMIN_PASSWORD_HASH must be a hash from npm run admin:hash, never the password itself.",
  );
} else if (Buffer.from(env("ADMIN_SESSION_SECRET"), "base64").length < 32) {
  warnings.push(
    "ADMIN_SESSION_SECRET must be 32 random bytes in base64: the admin panel stays closed.",
  );
}

if (/your_posthog/.test(env("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"))) {
  warnings.push(
    "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is still the placeholder from .env.example.",
  );
}

console.log(`Environment check (${process.env.VERCEL_ENV ?? "unknown"}):`);
for (const line of errors) console.log(`  ✗ ${line}`);
for (const line of warnings) console.log(`  ! ${line}`);
for (const line of notes) console.log(`  · ${line}`);
if (errors.length + warnings.length + notes.length === 0)
  console.log("  ✓ All set.");

if (errors.length > 0) {
  const where = "Vercel → your project → Settings → Environment Variables";
  if (production) {
    console.error(
      `\nThe build stops here. Fix the ✗ lines in ${where}, then redeploy.`,
    );
    process.exit(1);
  }
  console.warn(
    `\nThis preview will not work until the ✗ lines are fixed in ${where}.`,
  );
}
