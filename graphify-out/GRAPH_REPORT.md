# Graph Report - launchpad  (2026-12-11)

## Corpus Check
- 298 files · ~185,257 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .ttf 2, .example 1)

## Summary
- 2163 nodes · 6818 edges · 98 communities (92 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 45 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `62bba4f8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- state/github.ts
- modules.tsx
- github.test.ts
- profile.tsx
- plan.md — Launchpad: Job-Ready Platform for CS Graduates
- app-shell.tsx
- validate.ts
- package.json
- banner.ts
- ci.yml
- compilerOptions
- react
- scroll-motion.tsx
- github.tsx
- actions/documents.ts
- core/applications.ts
- store.ts
- .prettierrc.json
- AGENTS.md
- CLAUDE.md
- .claude/CLAUDE.md
- next
- suggestions.ts
- report-fixes.test.ts
- review.tsx
- linkedin-photo.tsx
- linkedin.tsx
- writer.ts
- dependencies
- scripts
- documents.tsx
- github-repo.tsx
- templates.tsx
- service.ts
- portrait.ts
- landing/ui.tsx
- admin-hash.mjs
- server/state.ts
- site.ts
- site-header.tsx
- portfolio.ts
- server/billing.ts
- admin/data.ts
- db.ts
- evaluation.ts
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
- read.ts
- keys.ts
- vitest
- eslint.config.mjs
- posthog-logs.ts
- website.tsx
- writer.test.ts
- app/page.tsx
- keys.ts
- cv-import.tsx
- frames.ts
- readiness-trend.tsx
- settings.tsx
- server/auth.ts
- lifecycle.ts
- package.json
- onboarding-data.test.ts
- auth-hook.ts
- app/ui.tsx
- job-parts.tsx
- terms/page.tsx
- Profile
- selectors.ts
- check-env.mjs
- actions/billing.ts
- Launchpad
- 6. Module specifications
- rewrite.ts
- entries.ts
- plans.ts
- state.db.test.ts
- 12. Build phases and task checklist
- Deploying to Vercel
- OnboardingScreen
- 1. Product summary
- 4. Tech stack (decided — ask before changing)
- vercel.json
- @mediapipe/tasks-vision

## God Nodes (most connected - your core abstractions)
1. `react` - 97 edges
2. `next` - 77 edges
3. `db()` - 74 edges
4. `useAppState()` - 70 edges
5. `lucide-react` - 67 edges
6. `notify()` - 44 edges
7. `vitest` - 32 edges
8. `btn` - 30 edges
9. `Profile` - 30 edges
10. `atsReport()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `15. Decision log` --references--> `saveAppState()`  [INFERRED]
  plan.md → app/actions/state.ts
- `9. Pricing and plans (for feature gating)` --references--> `can()`  [INFERRED]
  plan.md → lib/core/plans.ts
- `6.2 CV builder (PDF) + ATS checker` --references--> `Experience`  [INFERRED]
  plan.md → lib/core/types.ts
- `6.2 CV builder (PDF) + ATS checker` --references--> `Education`  [INFERRED]
  plan.md → lib/core/types.ts
- `Page()` --calls--> `CvScreen()`  [EXTRACTED]
  app/(app)/cv/page.tsx → components/app/screens/cv.tsx

## Import Cycles
- None detected.

## Communities (98 total, 6 thin omitted)

### Community 0 - "state/github.ts"
Cohesion: 0.10
Nodes (41): changeSummary(), activity(), JobPanel(), results(), SHORT, STEP_ICON, StepList(), timeLeft() (+33 more)

### Community 1 - "modules.tsx"
Cohesion: 0.28
Nodes (15): Bar(), Chip(), ConsistencyMock(), CoverLetterMock(), CvMock(), DocumentsMock(), GithubMock(), Keyword() (+7 more)

### Community 2 - "github.test.ts"
Cohesion: 0.16
Nodes (14): facts(), NOW, repo(), buildRepoMessage(), DESCRIPTION_MAX, MAX_TOPICS, mergeTopics(), MIN_TOPICS (+6 more)

### Community 3 - "profile.tsx"
Cohesion: 0.19
Nodes (21): metadata, Page(), AddButton(), categories, dates(), EducationFields(), ExperienceFields(), fromLines() (+13 more)

### Community 4 - "plan.md — Launchpad: Job-Ready Platform for CS Graduates"
Cohesion: 0.13
Nodes (15): 0. How to work on this project (agent rules), 10. Quality bar, 11. Known constraints (do not try to work around them), 13. Success metrics (instrument from Phase 1), 14. Open questions (ask the owner; do not assume), 15. Decision log, 16. References, 2. The eight modules (overview) (+7 more)

### Community 5 - "app-shell.tsx"
Cohesion: 0.11
Nodes (30): AppLayout(), AppShell(), BottomBar(), isActive(), MoreSheet(), Readiness(), ReviewButton(), Sidebar() (+22 more)

### Community 6 - "validate.ts"
Cohesion: 0.12
Nodes (13): BANNER_DESIGNS, applicationEventsSchema, bullets, day, education, experience, linkedinAiSchema, month (+5 more)

### Community 7 - "package.json"
Cohesion: 0.08
Nodes (26): devDependencies, husky@^9.1.7, lint-staged@^17.6.0, prettier@^3.10.1, prettier-plugin-tailwindcss@^0.8.1, @prisma/prisma7@^7.10.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3 (+18 more)

### Community 8 - "banner.ts"
Cohesion: 0.27
Nodes (24): arrow(), Block, blueprint(), boldShapes(), code(), contour(), DESIGNS, Draw (+16 more)

### Community 9 - "ci.yml"
Cohesion: 0.10
Nodes (20): env, name, runs-on, steps, concurrency, cancel-in-progress, group, NEXT_TELEMETRY_DISABLED (+12 more)

### Community 10 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 11 - "react"
Cohesion: 0.09
Nodes (56): ConfirmDialog(), Question(), AuroraSite(), BentoSite(), Tile(), EditorialSite(), Section(), bricolage (+48 more)

### Community 12 - "scroll-motion.tsx"
Cohesion: 0.40
Nodes (8): centre(), HeroMotion(), attachMagnetic(), attachTilt(), belowFold(), ScrollMotion(), gsap, @gsap/react

### Community 13 - "github.tsx"
Cohesion: 0.15
Nodes (34): metadata, Page(), useReview(), AtsPanel(), Target(), BioRow(), Filter, FinishedActions() (+26 more)

### Community 14 - "actions/documents.ts"
Cohesion: 0.18
Nodes (22): checkFile(), confirmUpload(), documentLink(), EXTENSION, prepareUpload(), Problem, refreshed(), removeDocument() (+14 more)

### Community 15 - "core/applications.ts"
Cohesion: 0.15
Nodes (26): applicationEmail(), day(), EmailKind, EMAILS, escape(), greeting(), interviewCalendar(), stamp() (+18 more)

### Community 16 - "store.ts"
Cohesion: 0.10
Nodes (45): AiSettingsSection(), KeyForm(), AiSwitcher(), Notices(), StateGate(), SyncIndicator(), activeAiLabel(), modelLabel() (+37 more)

### Community 21 - "next"
Cohesion: 0.07
Nodes (54): adminLogin(), adminLogout(), log(), LoginState, safeNext(), visitor(), wait(), AdminLoginPage() (+46 more)

### Community 22 - "suggestions.ts"
Cohesion: 0.15
Nodes (17): LinkedinSuggestions, Confidence, bioWorthProposing(), currentBio(), githubCounts(), suggestedBio(), profileHasContent(), LINKEDIN_TEXT (+9 more)

### Community 23 - "report-fixes.test.ts"
Cohesion: 0.18
Nodes (12): ConsistencyIssue, EXACT, FIELD_LABELS, findIssues(), normalise(), plain(), same(), Source (+4 more)

### Community 24 - "review.tsx"
Cohesion: 0.15
Nodes (21): inline(), Markdown(), CountUp(), acceptLabel(), CONFIDENCE_TONE, Finished(), OpenOptions, ProposalDetails() (+13 more)

### Community 25 - "linkedin-photo.tsx"
Cohesion: 0.11
Nodes (30): ColourPicker(), ADJUSTMENTS, AdjustPanel(), BackgroundPanel(), clamp(), CropViewport(), EditorBody(), FilterPanel() (+22 more)

### Community 26 - "linkedin.tsx"
Cohesion: 0.14
Nodes (28): metadata, Page(), FIELD_NAMES, LIMITS, LinkedinScreen(), BannerCanvas(), BannerTool(), FALLBACK_FONTS (+20 more)

### Community 27 - "writer.ts"
Cohesion: 0.09
Nodes (35): jobAdFromText(), CV_SYSTEM_PROMPT, JOB_AD_SYSTEM_PROMPT, LETTER_SYSTEM_PROMPT, letterMessage(), LINKEDIN_SYSTEM_PROMPT, linkedinMessage(), numbersFeedback() (+27 more)

### Community 28 - "dependencies"
Cohesion: 0.07
Nodes (30): dependencies, docx@9.16.0, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.73.0, next@16.4.6, @opentelemetry/exporter-logs-otlp-http@^0.301.2, @opentelemetry/resources@^3.1.1 (+22 more)

### Community 29 - "scripts"
Cohesion: 0.12
Nodes (17): scripts, admin:hash, ai:check, build, db:deploy, db:migrate, db:studio, dev (+9 more)

### Community 30 - "documents.tsx"
Cohesion: 0.18
Nodes (21): DocumentResult, metadata, Page(), DocumentsScreen(), EvidencePane(), DemoNote(), Disclosure(), PageHeader() (+13 more)

### Community 31 - "github-repo.tsx"
Cohesion: 0.11
Nodes (32): formatDuration(), HealthMeter(), missingParts(), MissingTags(), pageItems(), STATUS, shown(), useNow() (+24 more)

### Community 32 - "templates.tsx"
Cohesion: 0.24
Nodes (24): codeEmail(), emailChangeEmail(), firstName(), proWelcomeEmail(), securityNoticeEmail(), SIGN_IN, signInEmail(), welcomeEmail() (+16 more)

### Community 33 - "service.ts"
Cohesion: 0.13
Nodes (36): isTooThin(), describeApplyError(), can(), db(), GithubClient, githubClient(), request(), GithubError (+28 more)

### Community 34 - "portrait.ts"
Cohesion: 0.09
Nodes (38): handleOf(), Adjustments, applyLook(), FilterId, isNeutral(), Look, lookFor(), NEUTRAL (+30 more)

### Community 35 - "landing/ui.tsx"
Cohesion: 0.17
Nodes (15): metadata, Evaluation(), exampleAreas, exampleScore, points, HowItWorks(), Principles(), buttonPrimary (+7 more)

### Community 36 - "admin-hash.mjs"
Cohesion: 0.06
Nodes (26): args, emailAt, file, hash, hidden(), newSecret, readPassword(), salt (+18 more)

### Community 37 - "server/state.ts"
Cohesion: 0.10
Nodes (33): DEFAULT_SCAN_SETTINGS, BIO_STATUS, loadState(), record(), strings(), toProfile(), toProposal(), toRepoSummary() (+25 more)

### Community 38 - "site.ts"
Cohesion: 0.13
Nodes (22): geistMono, metadata, nohemi, RootLayout(), ConsentBanner(), CookieSettingsButton(), columns, MarqueeGroup() (+14 more)

### Community 39 - "site-header.tsx"
Cohesion: 0.18
Nodes (15): ContentItem, modules, principles, steps, Menu, menus, SiteHeader(), subscribeToScroll() (+7 more)

### Community 40 - "portfolio.ts"
Cohesion: 0.16
Nodes (17): generateMetadata(), instant, Page(), Props, Avatar(), AccountMenu(), SessionUser, avatarFromMetadata() (+9 more)

### Community 41 - "server/billing.ts"
Cohesion: 0.16
Nodes (23): flushPostHogLogsAfterResponse(), POST(), planForStatus(), BILLING_EVENTS, billingConfigured(), BillingProblem, BillingSnapshot, checkoutUrl() (+15 more)

### Community 42 - "admin/data.ts"
Cohesion: 0.05
Nodes (97): ActivityPage(), AdminActivityPage(), metadata, RESULT, AdminOverviewPage(), metadata, Overview(), RangePicker() (+89 more)

### Community 43 - "db.ts"
Cohesion: 0.18
Nodes (9): ids, cache, ssl(), twins, ensurePortfolioSlug(), portfolioBase(), portfolioSlug(), SLUG_PATTERN (+1 more)

### Community 44 - "evaluation.ts"
Cohesion: 0.25
Nodes (8): AREA_WEIGHTS, AreaId, AreaInput, AreaResult, clamp(), evaluate(), Evaluation, Fix

### Community 45 - "actions/ai.ts"
Cohesion: 0.30
Nodes (13): AiProblem, AiResult, CvResult, draftCoverLetter(), JobAdResult, LetterResult, readCv(), readJobAd() (+5 more)

### Community 46 - "cv-layout.ts"
Cohesion: 0.21
Nodes (19): CvDocument(), contactParts(), CV_TEMPLATES, CvOptions, cvPlainText(), CvSectionId, CvTemplate, defaultCvOptions (+11 more)

### Community 47 - "ats.ts"
Cohesion: 0.11
Nodes (34): ACTION_VERBS, ATS_CATEGORIES, AtsCategoryId, AtsJob, AtsReport, atsReport(), CATEGORY_WEIGHT, CLICHES (+26 more)

### Community 48 - "job-detail.tsx"
Cohesion: 0.12
Nodes (39): metadata, Page(), DetailsTab(), EmailsTab(), GenericDetail(), interviewLabel(), JobDetail(), JobTab (+31 more)

### Community 49 - "onboarding.tsx"
Cohesion: 0.12
Nodes (37): Combobox(), HeadlineField(), ListField(), LocationField(), PLACE_ICON, placeCache, RoleField(), usePlaces() (+29 more)

### Community 50 - "actions/github.ts"
Cohesion: 0.11
Nodes (31): deleteMyData(), ActionResult, applyApproved(), approveAll(), connectGithub(), disconnectGithub(), draftRepo(), finishScan() (+23 more)

### Community 51 - "nav.tsx"
Cohesion: 0.12
Nodes (27): AdminPanelLayout(), metadata, AdminAccount(), AdminFrame(), CurrentLinks(), isActive(), Links(), NAV (+19 more)

### Community 52 - "stripe-listen.mjs"
Cohesion: 0.25
Nodes (6): dotenv@^18.0.10, prisma@^7.10.1, dotenv, prisma, providers, shape

### Community 53 - "cv-ats.tsx"
Cohesion: 0.10
Nodes (31): metadata, Page(), CLOUD, FRAMEWORKS, IMPACT, IN_REVIEW, kindOf(), LANGUAGES (+23 more)

### Community 54 - "manifests.ts"
Cohesion: 0.45
Nodes (13): parseCargoToml(), parseComposerJson(), parseGemfile(), parseGoMod(), parseManifest(), parsePackageJson(), parsePom(), parsePubspec() (+5 more)

### Community 55 - "mock.ts"
Cohesion: 0.16
Nodes (19): DEP_TOPICS, draftRepoFromEvidence(), letterFromTemplates(), LetterInput, linkedinFromTemplates(), lowerFirst(), sentence(), strongestBullets() (+11 more)

### Community 56 - "github/types.ts"
Cohesion: 0.16
Nodes (16): DEPLOY_FILES, ENTRY_PATTERNS, issue(), NOISE, WEIGHTS, AccountAudit, Evidence, HygieneIssue (+8 more)

### Community 57 - "dashboard.tsx"
Cohesion: 0.16
Nodes (24): metadata, Page(), Applications(), CardHead(), CvTile(), DashboardScreen(), DateBlock(), Empty() (+16 more)

### Community 58 - "hero.tsx"
Cohesion: 0.33
Nodes (3): Doc, docs, PROFILE

### Community 59 - "cv-import.ts"
Cohesion: 0.12
Nodes (28): clean(), cvFromText(), emptyImport(), escape(), findLinks(), findPhone(), findSkills(), groundImport() (+20 more)

### Community 60 - "read.ts"
Cohesion: 0.21
Nodes (14): deriveFileFacts(), pickEntrypoints(), trimTree(), MANIFEST_FILES, ParsedManifest, fromBase64(), ApiRepo, ApiUser (+6 more)

### Community 61 - "keys.ts"
Cohesion: 0.15
Nodes (18): anthropicModels(), anthropicProvider(), describe(), ChatProvider, ChatRequest, ChatResult, geminiProvider(), KeyRefused (+10 more)

### Community 62 - "vitest"
Cohesion: 0.16
Nodes (8): mockProvider, inventedNumbers(), numbersIn(), lin, calls, sampleJobAds, sampleProfile, vitest

### Community 63 - "eslint.config.mjs"
Cohesion: 0.25
Nodes (7): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint-config-prettier@^10.1.8, eslint, eslint-config-next, eslint-config-prettier

### Community 64 - "posthog-logs.ts"
Cohesion: 0.29
Nodes (5): register(), host, loggerProvider, posthogLogger, token

### Community 65 - "website.tsx"
Cohesion: 0.36
Nodes (8): metadata, Page(), DEVICES, setWebsite(), TemplatePicker, WebsiteScreen(), WebsiteState, Site()

### Community 66 - "writer.test.ts"
Cohesion: 0.24
Nodes (8): launchpadProviders(), Answer, bothFree(), groqOnly(), helioJob, saved, Sent, sent

### Community 67 - "app/page.tsx"
Cohesion: 0.30
Nodes (15): Home(), Account(), AuthButtons(), FinalButtons(), FinalLinks(), MobileAccount(), MobileAuthLinks(), StartButton() (+7 more)

### Community 68 - "keys.ts"
Cohesion: 0.15
Nodes (24): chooseAi(), chooseAiModel(), KeyResult, removeAiKey(), run(), saveAiKey(), vendor, AI_VENDOR_IDS (+16 more)

### Community 69 - "cv-import.tsx"
Cohesion: 0.15
Nodes (21): CvImporter(), DateField(), ImportCvButton(), Entry(), fromLines(), lines(), Phase, Pick() (+13 more)

### Community 70 - "frames.ts"
Cohesion: 0.16
Nodes (16): contrast(), luminance(), mix(), readableOn(), Rgb, toHex(), toRgb(), curvedText() (+8 more)

### Community 71 - "readiness-trend.tsx"
Cohesion: 0.43
Nodes (7): dayLabel(), momentLabel(), PAD, ReadinessTrend(), sameDay(), TrendPoint, trendPoints()

### Community 72 - "settings.tsx"
Cohesion: 0.13
Nodes (16): metadata, Page(), played, ScreenMotion(), longDate(), PlanSection(), Row(), Section() (+8 more)

### Community 73 - "server/auth.ts"
Cohesion: 0.18
Nodes (16): GET(), GET(), POST(), currentUser(), devUser(), requireSupabaseEnv(), supabaseEnv(), APP_PATHS (+8 more)

### Community 74 - "lifecycle.ts"
Cohesion: 0.19
Nodes (15): GET(), link(), page(), SAMPLES, SUPABASE, appUrl(), Email, later() (+7 more)

### Community 75 - "package.json"
Cohesion: 0.10
Nodes (19): @anthropic-ai/sdk@1.6.0, fflate@0.8.4, @opentelemetry/api-logs@^0.223.0, @opentelemetry/sdk-logs@^3.1.1, @posthog/ai@^8.21.1, @prisma/client@^7.10.1, resend@6.37.0, engines (+11 more)

### Community 76 - "onboarding-data.test.ts"
Cohesion: 0.19
Nodes (16): GET(), load(), index, labels(), sample, Entry, makeEntry(), Place (+8 more)

### Community 77 - "auth-hook.ts"
Cohesion: 0.20
Nodes (12): failure(), POST(), LinkKind, authEmails(), confirmLink(), HookPayload, NOTICES, OTP_TYPE (+4 more)

### Community 78 - "app/ui.tsx"
Cohesion: 0.17
Nodes (10): ComboOption, Highlight(), ConnectGithub(), btn, inputClass, paddings, Surface, surfaces (+2 more)

### Community 79 - "job-parts.tsx"
Cohesion: 0.24
Nodes (11): STATUS_TONE, Tone, profile, Cliche, CLICHES, findCliches(), findPlaceholders(), paragraphCount() (+3 more)

### Community 80 - "terms/page.tsx"
Cohesion: 0.38
Nodes (9): NotFound(), metadata, PrivacyPage(), metadata, TermsPage(), Contact(), LegalPage(), operator() (+1 more)

### Community 81 - "Profile"
Cohesion: 0.20
Nodes (8): AiProvider, BEHAVIOURAL, Evidence, evidenceLines(), interviewPrep(), PrepQuestion, Requirement, Profile

### Community 82 - "selectors.ts"
Cohesion: 0.40
Nodes (9): checkCv(), appMetrics(), consistencyIssues(), consistencySources(), evaluation(), githubProgress(), profileCompleteness(), requiredDocs() (+1 more)

### Community 83 - "check-env.mjs"
Cohesion: 0.20
Nodes (9): admin, adminSet, appUrl, database, env(), errors, key, notes (+1 more)

### Community 84 - "actions/billing.ts"
Cohesion: 0.36
Nodes (9): BillingResult, BillingSlices, openBillingPortal(), origin(), refreshBilling(), run(), startCheckout(), explainBilling() (+1 more)

### Community 85 - "Launchpad"
Cohesion: 0.20
Nodes (8): Admin panel, CI, Credits, Getting started, Git hooks, How the app works, Launchpad, Scripts

### Community 86 - "6. Module specifications"
Cohesion: 0.20
Nodes (10): 6.0 Shared rules for all AI generation, 6.1 GitHub profile manager (built on gitms), 6.3 Cover letter, 6.4 Generic and tailored versions, 6.5 LinkedIn studio, 6.6 Personal website, 6.7 Documents pack, 6.8 Consistency checker (+2 more)

### Community 87 - "rewrite.ts"
Cohesion: 0.50
Nodes (6): hasResult(), improveBullet(), IRREGULAR, pastTense(), RESULT_PLACEHOLDER, withActionVerb()

### Community 88 - "entries.ts"
Cohesion: 0.64
Nodes (7): empty(), isBlankCertification(), isBlankEducation(), isBlankExperience(), isBlankProject(), noLines(), withoutBlankEntries()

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

### Community 93 - "OnboardingScreen"
Cohesion: 0.67
Nodes (3): metadata, Page(), OnboardingScreen()

### Community 94 - "1. Product summary"
Cohesion: 0.50
Nodes (4): 1. Product summary, Goals for v1, Non-goals for v1 (do NOT build), Target users

### Community 95 - "4. Tech stack (decided — ask before changing)"
Cohesion: 0.67
Nodes (3): 4. Tech stack (decided — ask before changing), Environment variables (`.env.example`, never commit real values), Repository layout

## Knowledge Gaps
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `state/github.ts`, `modules.tsx`, `profile.tsx`, `app-shell.tsx`, `scroll-motion.tsx`, `github.tsx`, `store.ts`, `next`, `review.tsx`, `linkedin-photo.tsx`, `linkedin.tsx`, `dependencies`, `documents.tsx`, `github-repo.tsx`, `templates.tsx`, `landing/ui.tsx`, `site.ts`, `site-header.tsx`, `portfolio.ts`, `admin/data.ts`, `cv-layout.ts`, `job-detail.tsx`, `onboarding.tsx`, `nav.tsx`, `cv-ats.tsx`, `dashboard.tsx`, `hero.tsx`, `website.tsx`, `app/page.tsx`, `cv-import.tsx`, `readiness-trend.tsx`, `settings.tsx`, `package.json`, `app/ui.tsx`, `terms/page.tsx`?**
  _High betweenness centrality (0.204) - this node is a cross-community bridge._
- **Should `state/github.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10359408033826638 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `state/github.ts`, `profile.tsx`, `app-shell.tsx`, `react`, `github.tsx`, `store.ts`, `review.tsx`, `linkedin.tsx`, `dependencies`, `documents.tsx`, `github-repo.tsx`, `landing/ui.tsx`, `site.ts`, `portfolio.ts`, `server/billing.ts`, `admin/data.ts`, `job-detail.tsx`, `onboarding.tsx`, `actions/github.ts`, `nav.tsx`, `cv-ats.tsx`, `dashboard.tsx`, `website.tsx`, `app/page.tsx`, `settings.tsx`, `server/auth.ts`, `lifecycle.ts`, `package.json`, `onboarding-data.test.ts`, `terms/page.tsx`, `actions/billing.ts`, `OnboardingScreen`?**
  _High betweenness centrality (0.118) - this node is a cross-community bridge._
- **Should `plan.md — Launchpad: Job-Ready Platform for CS Graduates` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `react` to `state/github.ts`, `modules.tsx`, `profile.tsx`, `app-shell.tsx`, `github.tsx`, `store.ts`, `next`, `review.tsx`, `linkedin-photo.tsx`, `linkedin.tsx`, `dependencies`, `documents.tsx`, `github-repo.tsx`, `landing/ui.tsx`, `site.ts`, `site-header.tsx`, `portfolio.ts`, `admin/data.ts`, `job-detail.tsx`, `onboarding.tsx`, `nav.tsx`, `cv-ats.tsx`, `dashboard.tsx`, `website.tsx`, `app/page.tsx`, `cv-import.tsx`, `settings.tsx`, `package.json`, `app/ui.tsx`, `terms/page.tsx`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `app-shell.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1126984126984127 - nodes in this community are weakly interconnected._
- **Should `validate.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._