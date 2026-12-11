# Graph Report - launchpad  (2026-12-11)

## Corpus Check
- 298 files · ~185,607 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .ttf 2, .example 1)

## Summary
- 2165 nodes · 6820 edges · 85 communities (80 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 45 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `31f0f4fe`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- github.tsx
- modules.tsx
- ai-settings.tsx
- profile.tsx
- plan.md — Launchpad: Job-Ready Platform for CS Graduates
- app-shell.tsx
- notify
- package.json
- banner.ts
- ci.yml
- compilerOptions
- react
- scroll-motion.tsx
- questions.ts
- actions/documents.ts
- vitest
- store.ts
- .prettierrc.json
- AGENTS.md
- CLAUDE.md
- .claude/CLAUDE.md
- next
- report-fixes.test.ts
- review.tsx
- linkedin-photo.tsx
- linkedin.tsx
- writer.ts
- dependencies
- scripts
- documents.tsx
- templates.tsx
- service.ts
- portrait.ts
- landing/ui.tsx
- admin-hash.mjs
- server/state.ts
- site.ts
- site-header.tsx
- loadState
- server/billing.ts
- admin/data.ts
- db.ts
- selectors.ts
- actions/ai.ts
- cv-layout.ts
- ats.ts
- job-detail.tsx
- onboarding.tsx
- actions/github.ts
- nav.tsx
- stripe-listen.mjs
- cv-ats.tsx
- manifests.ts
- mock.ts
- github/types.ts
- dashboard.tsx
- hero.tsx
- cv-import.ts
- keys.ts
- ai-facts.ts
- eslint.config.mjs
- posthog-logs.ts
- react
- app/page.tsx
- keys.ts
- cv-import.tsx
- settings.tsx
- emails/route.ts
- package.json
- onboarding-data.test.ts
- auth-hook.ts
- next
- core.test.ts
- check-env.mjs
- actions/billing.ts
- Launchpad
- 6. Module specifications
- core/types.ts
- plans.ts
- state.db.test.ts
- 12. Build phases and task checklist
- Deploying to Vercel
- 1. Product summary
- 4. Tech stack (decided — ask before changing)
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `react` - 97 edges
2. `next` - 77 edges
3. `db()` - 74 edges
4. `useAppState()` - 70 edges
5. `lucide-react` - 67 edges
6. `notify()` - 44 edges
7. `vitest` - 32 edges
8. `Profile` - 30 edges
9. `btn` - 30 edges
10. `atsReport()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `9. Pricing and plans (for feature gating)` --references--> `can()`  [INFERRED]
  plan.md → lib/core/plans.ts
- `15. Decision log` --references--> `saveAppState()`  [INFERRED]
  plan.md → app/actions/state.ts
- `6.2 CV builder (PDF) + ATS checker` --references--> `Education`  [INFERRED]
  plan.md → lib/core/types.ts
- `6.2 CV builder (PDF) + ATS checker` --references--> `Experience`  [INFERRED]
  plan.md → lib/core/types.ts
- `link()` --calls--> `appUrl()`  [EXTRACTED]
  app/api/dev/emails/route.ts → lib/app-url.ts

## Import Cycles
- None detected.

## Communities (85 total, 5 thin omitted)

### Community 0 - "github.tsx"
Cohesion: 0.05
Nodes (113): metadata, Page(), BioRow(), changeSummary(), ConnectGithub(), Filter, FinishedActions(), GithubScreen() (+105 more)

### Community 1 - "modules.tsx"
Cohesion: 0.26
Nodes (16): Bar(), Chip(), ConsistencyMock(), CoverLetterMock(), CvMock(), DocumentsMock(), GithubMock(), Keyword() (+8 more)

### Community 2 - "ai-settings.tsx"
Cohesion: 0.30
Nodes (15): AiSettingsSection(), KeyForm(), AiSwitcher(), activeAiLabel(), AI_VENDORS, AiVendor, modelLabel(), VendorInfo (+7 more)

### Community 3 - "profile.tsx"
Cohesion: 0.16
Nodes (26): metadata, Page(), ImportCvButton(), AddButton(), categories, dates(), EducationFields(), ExperienceFields() (+18 more)

### Community 4 - "plan.md — Launchpad: Job-Ready Platform for CS Graduates"
Cohesion: 0.13
Nodes (15): 0. How to work on this project (agent rules), 10. Quality bar, 11. Known constraints (do not try to work around them), 13. Success metrics (instrument from Phase 1), 14. Open questions (ask the owner; do not assume), 15. Decision log, 16. References, 2. The eight modules (overview) (+7 more)

### Community 5 - "app-shell.tsx"
Cohesion: 0.11
Nodes (31): AppLayout(), AppShell(), BottomBar(), isActive(), MoreSheet(), Readiness(), ReviewButton(), Sidebar() (+23 more)

### Community 6 - "notify"
Cohesion: 0.29
Nodes (15): call(), draftCoverLetter(), writeLinkedinTexts(), call(), manageBilling(), upgradeToPro(), take(), leaveTo() (+7 more)

### Community 7 - "package.json"
Cohesion: 0.08
Nodes (26): devDependencies, husky@^9.1.7, lint-staged@^17.6.0, prettier@^3.10.1, prettier-plugin-tailwindcss@^0.8.1, @prisma/prisma7@^7.10.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3 (+18 more)

### Community 8 - "banner.ts"
Cohesion: 0.17
Nodes (35): arrow(), BANNER_HEIGHT, BANNER_WIDTH, Block, blueprint(), boldShapes(), code(), contour() (+27 more)

### Community 9 - "ci.yml"
Cohesion: 0.10
Nodes (20): env, name, runs-on, steps, concurrency, cancel-in-progress, group, NEXT_TELEMETRY_DISABLED (+12 more)

### Community 10 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 11 - "react"
Cohesion: 0.10
Nodes (50): AuroraSite(), BentoSite(), Tile(), EditorialSite(), Section(), bricolage, fraunces, instrumentSerif (+42 more)

### Community 12 - "scroll-motion.tsx"
Cohesion: 0.40
Nodes (8): centre(), HeroMotion(), attachMagnetic(), attachTilt(), belowFold(), ScrollMotion(), gsap, @gsap/react

### Community 13 - "questions.ts"
Cohesion: 0.22
Nodes (11): ConfirmDialog(), Question(), answerConfirm(), confirmAction(), ConfirmRequest, currentConfirm(), emit(), listeners (+3 more)

### Community 14 - "actions/documents.ts"
Cohesion: 0.18
Nodes (22): checkFile(), confirmUpload(), documentLink(), EXTENSION, prepareUpload(), Problem, refreshed(), removeDocument() (+14 more)

### Community 15 - "vitest"
Cohesion: 0.12
Nodes (17): mockProvider, applicationEmail(), day(), EmailKind, EMAILS, escape(), greeting(), interviewCalendar() (+9 more)

### Community 16 - "store.ts"
Cohesion: 0.14
Nodes (22): Notices(), StateGate(), SyncIndicator(), dismiss(), emit(), EMPTY, listeners, Notice (+14 more)

### Community 21 - "next"
Cohesion: 0.06
Nodes (64): adminLogin(), adminLogout(), log(), LoginState, safeNext(), visitor(), wait(), AdminLoginPage() (+56 more)

### Community 23 - "report-fixes.test.ts"
Cohesion: 0.22
Nodes (10): ConsistencyField, ConsistencyIssue, EXACT, FIELD_LABELS, normalise(), plain(), same(), Source (+2 more)

### Community 24 - "review.tsx"
Cohesion: 0.12
Nodes (24): inline(), Markdown(), CountUp(), acceptLabel(), CONFIDENCE_TONE, Finished(), OpenOptions, ProposalDetails() (+16 more)

### Community 25 - "linkedin-photo.tsx"
Cohesion: 0.08
Nodes (44): ADJUSTMENTS, AdjustPanel(), BackgroundPanel(), clamp(), CropViewport(), EditorBody(), FilterPanel(), FramePanel() (+36 more)

### Community 26 - "linkedin.tsx"
Cohesion: 0.13
Nodes (30): metadata, Page(), ColourPicker(), ReviewProvider(), LinkedinTile(), FIELD_NAMES, LIMITS, LinkedinScreen() (+22 more)

### Community 27 - "writer.ts"
Cohesion: 0.08
Nodes (37): jobAdFromText(), CV_SYSTEM_PROMPT, JOB_AD_SYSTEM_PROMPT, LETTER_SYSTEM_PROMPT, letterMessage(), LINKEDIN_SYSTEM_PROMPT, linkedinMessage(), numbersFeedback() (+29 more)

### Community 28 - "dependencies"
Cohesion: 0.06
Nodes (31): dependencies, docx@9.16.0, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.73.0, next@16.4.6, @opentelemetry/api-logs@^0.223.0, @opentelemetry/exporter-logs-otlp-http@^0.301.2 (+23 more)

### Community 29 - "scripts"
Cohesion: 0.12
Nodes (17): scripts, admin:hash, ai:check, build, db:deploy, db:migrate, db:studio, dev (+9 more)

### Community 30 - "documents.tsx"
Cohesion: 0.19
Nodes (20): DocumentResult, metadata, Page(), DocumentsScreen(), DemoNote(), ACCEPTED, Compressed, compressForUpload() (+12 more)

### Community 32 - "templates.tsx"
Cohesion: 0.24
Nodes (24): codeEmail(), emailChangeEmail(), firstName(), proWelcomeEmail(), securityNoticeEmail(), SIGN_IN, signInEmail(), welcomeEmail() (+16 more)

### Community 33 - "service.ts"
Cohesion: 0.09
Nodes (53): isTooThin(), pickEntrypoints(), trimTree(), MANIFEST_FILES, describeApplyError(), mergeTopics(), planCalls(), validateDraft() (+45 more)

### Community 34 - "portrait.ts"
Cohesion: 0.11
Nodes (33): handleOf(), Adjustments, applyLook(), FilterId, isNeutral(), Look, lookFor(), NEUTRAL (+25 more)

### Community 35 - "landing/ui.tsx"
Cohesion: 0.23
Nodes (11): Evaluation(), exampleAreas, exampleScore, points, Principles(), container, leadTones, SectionHeading() (+3 more)

### Community 36 - "admin-hash.mjs"
Cohesion: 0.11
Nodes (14): count, countries, out, places, regions, root, seen, target (+6 more)

### Community 37 - "server/state.ts"
Cohesion: 0.06
Nodes (47): saveAppState(), SaveResult, DEFAULT_SCAN_SETTINGS, NotSignedIn, requireUser(), finishesOnboarding(), BIO_STATUS, SaveError (+39 more)

### Community 38 - "site.ts"
Cohesion: 0.13
Nodes (23): geistMono, metadata, nohemi, RootLayout(), ConsentBanner(), CookieSettingsButton(), columns, MarqueeGroup() (+15 more)

### Community 39 - "site-header.tsx"
Cohesion: 0.18
Nodes (14): ContentItem, modules, principles, steps, Menu, menus, SiteHeader(), subscribeToScroll() (+6 more)

### Community 40 - "loadState"
Cohesion: 0.13
Nodes (23): GET(), GET(), generateMetadata(), instant, Page(), Props, avatarFromMetadata(), HOSTS (+15 more)

### Community 41 - "server/billing.ts"
Cohesion: 0.17
Nodes (23): flushPostHogLogsAfterResponse(), POST(), planForStatus(), BILLING_EVENTS, billingConfigured(), BillingProblem, BillingSnapshot, checkoutUrl() (+15 more)

### Community 42 - "admin/data.ts"
Cohesion: 0.05
Nodes (98): ActivityPage(), AdminActivityPage(), metadata, RESULT, AdminOverviewPage(), metadata, Overview(), RangePicker() (+90 more)

### Community 43 - "db.ts"
Cohesion: 0.16
Nodes (12): deleteMyData(), lin, cache, ssl(), twins, ensurePortfolioSlug(), portfolioTag(), storageConfigured() (+4 more)

### Community 44 - "selectors.ts"
Cohesion: 0.12
Nodes (25): checkCv(), findIssues(), Cliche, CLICHES, findCliches(), paragraphCount(), WORD_LIMIT, wordCount() (+17 more)

### Community 45 - "actions/ai.ts"
Cohesion: 0.24
Nodes (14): AiProblem, AiResult, CvResult, draftCoverLetter(), JobAdResult, LetterResult, readCv(), readJobAd() (+6 more)

### Community 46 - "cv-layout.ts"
Cohesion: 0.14
Nodes (30): metadata, Page(), CvDocument(), CV_COLOURS, CvPaper(), CvScreen(), DesignBar(), fileBase() (+22 more)

### Community 47 - "ats.ts"
Cohesion: 0.10
Nodes (31): ACTION_VERBS, ATS_CATEGORIES, AtsCategoryId, AtsJob, atsReport(), CATEGORY_WEIGHT, CLICHES, cliches() (+23 more)

### Community 48 - "job-detail.tsx"
Cohesion: 0.08
Nodes (57): metadata, Page(), DetailsTab(), EmailsTab(), GenericDetail(), interviewLabel(), JobDetail(), JobTab (+49 more)

### Community 49 - "onboarding.tsx"
Cohesion: 0.14
Nodes (27): metadata, Page(), Combobox(), ComboOption, Highlight(), HeadlineField(), ListField(), LocationField() (+19 more)

### Community 50 - "actions/github.ts"
Cohesion: 0.19
Nodes (18): ActionResult, applyApproved(), approveAll(), connectGithub(), disconnectGithub(), draftRepo(), finishScan(), GithubSlices (+10 more)

### Community 51 - "nav.tsx"
Cohesion: 0.12
Nodes (27): AdminPanelLayout(), metadata, AdminAccount(), AdminFrame(), CurrentLinks(), isActive(), Links(), NAV (+19 more)

### Community 52 - "stripe-listen.mjs"
Cohesion: 0.15
Nodes (9): dotenv@^18.0.10, prisma@^7.10.1, dotenv, prisma, providers, shape, env, events (+1 more)

### Community 53 - "cv-ats.tsx"
Cohesion: 0.13
Nodes (22): AtsPanel(), CLOUD, FRAMEWORKS, IMPACT, IN_REVIEW, kindOf(), LANGUAGES, ScoreRing() (+14 more)

### Community 54 - "manifests.ts"
Cohesion: 0.45
Nodes (13): parseCargoToml(), parseComposerJson(), parseGemfile(), parseGoMod(), parseManifest(), parsePackageJson(), parsePom(), parsePubspec() (+5 more)

### Community 55 - "mock.ts"
Cohesion: 0.12
Nodes (18): DEP_TOPICS, draftRepoFromEvidence(), letterFromTemplates(), LetterInput, linkedinFromTemplates(), lowerFirst(), sentence(), strongestBullets() (+10 more)

### Community 56 - "github/types.ts"
Cohesion: 0.10
Nodes (29): DEPLOY_FILES, deriveFileFacts(), ENTRY_PATTERNS, issue(), NOISE, WEIGHTS, facts(), NOW (+21 more)

### Community 57 - "dashboard.tsx"
Cohesion: 0.13
Nodes (28): metadata, Page(), Applications(), CardHead(), CvTile(), DashboardScreen(), DateBlock(), Empty() (+20 more)

### Community 58 - "hero.tsx"
Cohesion: 0.26
Nodes (8): StartButton(), StartLink(), Doc, docs, HeroArt(), PROFILE, Hero(), Line()

### Community 59 - "cv-import.ts"
Cohesion: 0.18
Nodes (23): clean(), cvFromText(), emptyImport(), escape(), findLinks(), findPhone(), findSkills(), groundImport() (+15 more)

### Community 61 - "keys.ts"
Cohesion: 0.12
Nodes (29): anthropicModels(), anthropicProvider(), describe(), ChatProvider, geminiProvider(), KeyRefused, launchpadDescription(), launchpadProviders() (+21 more)

### Community 62 - "ai-facts.ts"
Cohesion: 0.47
Nodes (7): factsFingerprint(), inventedNumbers(), line(), numbersIn(), period(), profileFacts(), writeLinkedin()

### Community 63 - "eslint.config.mjs"
Cohesion: 0.25
Nodes (7): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint-config-prettier@^10.1.8, eslint, eslint-config-next, eslint-config-prettier

### Community 64 - "posthog-logs.ts"
Cohesion: 0.29
Nodes (5): register(), host, loggerProvider, posthogLogger, token

### Community 65 - "react"
Cohesion: 0.11
Nodes (19): metadata, Page(), CopyButton(), played, ScreenMotion(), DEVICES, setWebsite(), TemplatePicker (+11 more)

### Community 67 - "app/page.tsx"
Cohesion: 0.26
Nodes (13): Home(), Avatar(), Account(), AuthButtons(), FinalButtons(), FinalLinks(), AccountMenu(), MobileAccount() (+5 more)

### Community 68 - "keys.ts"
Cohesion: 0.22
Nodes (15): chooseAi(), chooseAiModel(), KeyResult, removeAiKey(), run(), saveAiKey(), vendor, AI_VENDOR_IDS (+7 more)

### Community 69 - "cv-import.tsx"
Cohesion: 0.17
Nodes (18): CvImporter(), DateField(), Entry(), fromLines(), lines(), Phase, Pick(), Reading() (+10 more)

### Community 72 - "settings.tsx"
Cohesion: 0.29
Nodes (10): metadata, Page(), longDate(), PlanSection(), Row(), Section(), SettingsScreen(), useStripeReturn() (+2 more)

### Community 74 - "emails/route.ts"
Cohesion: 0.29
Nodes (6): GET(), link(), page(), SAMPLES, SUPABASE, Email

### Community 75 - "package.json"
Cohesion: 0.10
Nodes (19): @anthropic-ai/sdk@1.6.0, fflate@0.8.4, @mediapipe/tasks-vision@1.2.3, @opentelemetry/sdk-logs@^3.1.1, pdfjs-dist@6.5.438, pg@^8.23.1, posthog-node@^6.0.5, engines (+11 more)

### Community 76 - "onboarding-data.test.ts"
Cohesion: 0.11
Nodes (27): GET(), load(), index, labels(), sample, Entry, makeEntry(), PlaceData (+19 more)

### Community 77 - "auth-hook.ts"
Cohesion: 0.19
Nodes (15): failure(), POST(), LinkKind, authEmails(), confirmLink(), HookPayload, NOTICES, OTP_TYPE (+7 more)

### Community 80 - "next"
Cohesion: 0.15
Nodes (19): LogInPage(), metadata, metadata, NotFound(), metadata, PrivacyPage(), metadata, SignUpPage() (+11 more)

### Community 81 - "core.test.ts"
Cohesion: 0.16
Nodes (19): cleanTitle(), AtsReport, profile, BEHAVIOURAL, Evidence, evidenceLines(), InterviewPrep, interviewPrep() (+11 more)

### Community 83 - "check-env.mjs"
Cohesion: 0.20
Nodes (9): admin, adminSet, appUrl, database, env(), errors, key, notes (+1 more)

### Community 84 - "actions/billing.ts"
Cohesion: 0.23
Nodes (14): BillingResult, BillingSlices, openBillingPortal(), origin(), refreshBilling(), run(), startCheckout(), appUrl() (+6 more)

### Community 85 - "Launchpad"
Cohesion: 0.20
Nodes (8): Admin panel, CI, Credits, Getting started, Git hooks, How the app works, Launchpad, Scripts

### Community 86 - "6. Module specifications"
Cohesion: 0.20
Nodes (10): 6.0 Shared rules for all AI generation, 6.1 GitHub profile manager (built on gitms), 6.3 Cover letter, 6.4 Generic and tailored versions, 6.5 LinkedIn studio, 6.6 Personal website, 6.7 Documents pack, 6.8 Consistency checker (+2 more)

### Community 88 - "core/types.ts"
Cohesion: 0.22
Nodes (16): empty(), isBlankCertification(), isBlankEducation(), isBlankExperience(), isBlankProject(), noLines(), withoutBlankEntries(), Certification (+8 more)

### Community 89 - "plans.ts"
Cohesion: 0.43
Nodes (5): Feature, FREE_LIMITS, PlanId, PLANS, PRO_PRICE

### Community 90 - "state.db.test.ts"
Cohesion: 0.48
Nodes (5): decryptToken(), encryptToken(), key(), ada, grace

### Community 91 - "12. Build phases and task checklist"
Cohesion: 0.33
Nodes (6): 12. Build phases and task checklist, Later (not v1), Phase 0 — Validate (weeks 1–3) — owner-led, minimal code, Phase 1 — Foundation + MVP (weeks 4–12), Phase 2 — Private beta (weeks 13–18), 50–100 students, Phase 3 — Launch v1 (weeks 19–26)

### Community 92 - "Deploying to Vercel"
Cohesion: 0.33
Nodes (6): 1. Import the project, 2. Add the environment variables, 3. Database migrations, 4. Connect the outside services to the new address, Deploying to Vercel, Good to know

### Community 94 - "1. Product summary"
Cohesion: 0.50
Nodes (4): 1. Product summary, Goals for v1, Non-goals for v1 (do NOT build), Target users

### Community 95 - "4. Tech stack (decided — ask before changing)"
Cohesion: 0.67
Nodes (3): 4. Tech stack (decided — ask before changing), Environment variables (`.env.example`, never commit real values), Repository layout

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `github.tsx`, `modules.tsx`, `ai-settings.tsx`, `profile.tsx`, `app-shell.tsx`, `react`, `scroll-motion.tsx`, `questions.ts`, `store.ts`, `next`, `review.tsx`, `linkedin-photo.tsx`, `linkedin.tsx`, `dependencies`, `documents.tsx`, `templates.tsx`, `landing/ui.tsx`, `site.ts`, `site-header.tsx`, `admin/data.ts`, `cv-layout.ts`, `job-detail.tsx`, `onboarding.tsx`, `nav.tsx`, `cv-ats.tsx`, `dashboard.tsx`, `hero.tsx`, `app/page.tsx`, `cv-import.tsx`, `settings.tsx`, `package.json`, `next`?**
  _High betweenness centrality (0.156) - this node is a cross-community bridge._
- **Should `github.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05219047619047619 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `github.tsx`, `ai-settings.tsx`, `profile.tsx`, `app-shell.tsx`, `react`, `store.ts`, `next`, `review.tsx`, `linkedin.tsx`, `dependencies`, `documents.tsx`, `server/state.ts`, `site.ts`, `loadState`, `server/billing.ts`, `admin/data.ts`, `db.ts`, `cv-layout.ts`, `job-detail.tsx`, `onboarding.tsx`, `nav.tsx`, `cv-ats.tsx`, `dashboard.tsx`, `react`, `app/page.tsx`, `settings.tsx`, `package.json`, `onboarding-data.test.ts`, `actions/billing.ts`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Should `plan.md — Launchpad: Job-Ready Platform for CS Graduates` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `react` to `github.tsx`, `modules.tsx`, `ai-settings.tsx`, `profile.tsx`, `app-shell.tsx`, `questions.ts`, `store.ts`, `next`, `review.tsx`, `linkedin-photo.tsx`, `linkedin.tsx`, `dependencies`, `documents.tsx`, `landing/ui.tsx`, `site.ts`, `site-header.tsx`, `admin/data.ts`, `cv-layout.ts`, `job-detail.tsx`, `onboarding.tsx`, `nav.tsx`, `cv-ats.tsx`, `dashboard.tsx`, `react`, `app/page.tsx`, `cv-import.tsx`, `settings.tsx`, `package.json`, `next`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Should `app-shell.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._