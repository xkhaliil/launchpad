# Launchpad

Job-ready platform for CS graduates. See [plan.md](plan.md) for the product plan.

## Getting started

Requires Node.js 24 (see `.nvmrc`).

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Script                  | What it does                                            |
| ----------------------- | ------------------------------------------------------- |
| `npm run dev`           | Start the dev server                                    |
| `npm run build`         | Production build (on Vercel, checks the env vars first) |
| `npm run lint`          | Run ESLint                                              |
| `npm run typecheck`     | Generate route types and run `tsc --noEmit`             |
| `npm test`              | Run unit tests with Vitest                              |
| `npm run evals`         | Run the AI evals (real requests; see AI evals)          |
| `npm run format`        | Format all files with Prettier                          |
| `npm run format:check`  | Check formatting without writing (used by CI)           |
| `npm run db:deploy`     | Apply the database migrations (`prisma migrate deploy`) |
| `npm run db:migrate`    | Make a new migration in development                     |
| `npm run ai:check`      | Check the AI keys in `.env.local`                       |
| `npm run stripe:listen` | Forward Stripe's test webhooks to the local server      |
| `npm run admin:hash`    | Make the admin password hash (see Admin panel)          |

## How the app works

- **Sign-in:** Supabase Auth (email link, GitHub, Google). `proxy.ts` keeps
  the session fresh; `/auth/callback` finishes sign-in.
- **Data:** Postgres on Supabase, through Prisma only (`prisma/schema.prisma`,
  `lib/server/db.ts`), with row-level security on every table. Files go to a
  private Supabase Storage bucket.
- **Logic:** `lib/core/` holds the tested rules: ATS checks, keyword
  matching, scoring, the application tracker.
- **AI:** free providers first (Groq, then Cloudflare), or the student's own
  key; templates when none answers (`lib/server/ai/`).
- **Payments and email:** Stripe (Pro) and Resend.
- **Analytics and monitoring:** PostHog events (only after the visitor agrees),
  error tracking and AI traces; server timings for the service level
  objectives (`lib/core/slo.ts`); an A/B test on onboarding
  (`lib/core/experiments.ts`). The admin panel shows all three.

## Deploying to Vercel

The repository deploys as it is: Vercel detects Next.js, `npm install` builds
the Prisma client and copies the MediaPipe runtime (`postinstall`), and
`vercel.json` runs the functions in Dublin (`dub1`), next to the Supabase
database (eu-west-1).

### 1. Import the project

Vercel → Add New → Project → import `xkhaliil/launchpad`. Leave the
framework, root directory and commands as detected.

### 2. Add the environment variables

Project → Settings → Environment Variables, for **Production** (and
**Preview** if you use preview links). The names and where each value comes
from are in `.env.example`.

| Variable                                                     | Needed  | Note                                                                                        |
| ------------------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                                   | Yes     |                                                                                             |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                       | Yes     |                                                                                             |
| `SUPABASE_SECRET_KEY`                                        | Yes     | Server only.                                                                                |
| `DATABASE_URL`                                               | Yes     | The transaction pooler, port 6543.                                                          |
| `TOKEN_ENCRYPTION_KEY`                                       | Yes     | The **same** key as locally if it is the same database, or stored tokens and keys are lost. |
| `NEXT_PUBLIC_APP_URL`                                        | Later   | Your `https://` domain. Empty: the project's `vercel.app` domain is used.                   |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`                 | For Pro | The webhook secret comes from step 4, not from `stripe:listen`.                             |
| `RESEND_API_KEY`, `EMAIL_FROM`                               | Email   | `EMAIL_FROM` on a domain verified in Resend.                                                |
| `GROQ_API_KEY`, `CLOUDFLARE_*`                               | AI      | Without them, drafts come from templates.                                                   |
| `NEXT_PUBLIC_POSTHOG_*`                                      | No      | Analytics.                                                                                  |
| `EXPERIMENT_ONBOARDING_LENGTH`                               | No      | The onboarding A/B test: empty or `split` runs it, `off`, `control` or `short` stops it.    |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET` | Admin   | The same values as in `.env.local` (see Admin panel).                                       |
| `DIRECT_URL`, `DATABASE_CA_CERT`                             | No      | Migrations run from your computer (step 3).                                                 |

Never set `LAUNCHPAD_DEV_USER_ID` on Vercel. A production build stops with a
list of what is missing or wrong (`scripts/check-env.mjs`, names only, never
values); a preview build only warns. A changed variable takes effect at the
next deploy.

### 3. Database migrations

Migrations are not part of the build, so a preview never changes the
production database. Before deploying a change that adds one, run it from
your computer against the production database:

```bash
npm run db:deploy
```

### 4. Connect the outside services to the new address

With `<domain>` the site's address (for example `launchpad.vercel.app`):

- **Supabase** → Authentication → URL Configuration: Site URL
  `https://<domain>`, and add `https://<domain>/**` to the redirect URLs.
  GitHub and Google sign-in keep their callback at Supabase.
- **Stripe** → Developers → Webhooks → add an endpoint at
  `https://<domain>/api/stripe/webhook` with the events in
  `lib/server/stripe-events.json`. Put its signing secret in
  `STRIPE_WEBHOOK_SECRET`, then redeploy.
- **Resend** (optional): to send sign-in emails through Launchpad, Supabase →
  Authentication → Hooks → Send Email → `https://<domain>/api/auth/email`,
  and its secret in `SUPABASE_EMAIL_HOOK_SECRET`.

### Good to know

- Supabase's free plan pauses a project after about a week without use; the
  site then cannot sign anyone in until it is restored in Supabase.
- `NEXT_PUBLIC_` values are written into the browser code at build time, and
  everyone can read them: never put a secret under such a name (the build
  check refuses known secret keys there).

## Admin panel

`/admin` is a read-only panel for monitoring Launchpad: students, activity,
revenue and the health of every service. It has its own sign-in, separate
from students' accounts.

- **Set it up:** `npm run admin:hash -- --write --email you@example.com`
  asks for a password (twice, hidden) and writes `ADMIN_EMAIL`,
  `ADMIN_PASSWORD_HASH` (scrypt) and `ADMIN_SESSION_SECRET` to
  `.env.local`. Copy the same three to Vercel. The password itself is never
  stored or written in the code.
- **Change the password:** run the same command again; every admin session
  ends.
- **Safety:** sessions are signed, HTTP-only cookies that last 8 hours; after
  5 wrong passwords from one address (or 50 overall) in 15 minutes, signing
  in pauses; every attempt is in Activity → Admin sign-ins. Use a long
  passphrase in production.

## Experiments, service levels and AI evals

- **A/B test:** new accounts (from 17 December 2026) are split 50/50 between
  the 6-step onboarding and a 4-step one without Education and GitHub. The
  variant comes from a hash of the account id, so it never changes, and the
  server sends it with the app state. Admin → Experiments shows the share
  that finished onboarding per variant, two guardrails and whether the gap
  is more than chance. The flag `EXPERIMENT_ONBOARDING_LENGTH` stops the
  test or rolls one variant out to everyone.
- **Service levels:** opening the app and saving answer within 1 s for 95%
  of requests, 99.5% succeed; AI drafts within 20 s for 95%, 98% succeed.
  The server times each request after answering (table `request_metrics`,
  no user data, kept 30 days); Admin → System compares the last 7 days with
  the targets. Errors are tracked in PostHog.
- **AI evals:** `npm run evals` runs 15 cases (reading job ads, cover
  letters, LinkedIn texts) against the free AI, grades each with code
  checks taken from the prompts' rules, and writes `evals/RESULTS.md` with
  the pass rate, latency and the cost of one request at list price. It
  needs the AI keys in `.env.local` and is not part of `npm test`.

## Git hooks

Husky runs `lint-staged` on every commit: staged files are fixed with ESLint and
formatted with Prettier. Hooks are installed automatically by `npm install`.

## CI

`.github/workflows/ci.yml` runs on every push: format check, lint, typecheck, tests
and build.

## Credits

Place suggestions in the location fields use [GeoNames](https://www.geonames.org)
data (CC BY 4.0): `lib/server/places.json`, rebuilt with
`node scripts/build-places.mjs <folder>` (instructions in the script).
