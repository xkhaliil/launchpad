# Graph Report - launchpad  (2026-12-09)

## Corpus Check
- 240 files · ~138,479 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .ttf 2, .example 1)

## Summary
- 1758 nodes · 5501 edges · 73 communities (68 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 35 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3ddc8a4f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- state/github.ts
- modules.tsx
- github.test.ts
- profile.tsx
- plan.md — Launchpad: Job-Ready Platform for CS Graduates
- app-shell.tsx
- server/state.ts
- package.json
- banner.ts
- ci.yml
- compilerOptions
- react
- scroll-motion.tsx
- github.tsx
- actions/documents.ts
- jobs.tsx
- app/ui.tsx
- .prettierrc.json
- AGENTS.md
- CLAUDE.md
- .claude/CLAUDE.md
- next
- github-selectors.ts
- core.test.ts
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
- app/page.tsx
- copy-mediapipe.mjs
- state/types.ts
- next
- site-header.tsx
- portfolio.ts
- server/billing.ts
- store.ts
- db.ts
- evaluation.ts
- actions/ai.ts
- cv-layout.ts
- ats.ts
- job-detail.tsx
- actions/state.ts
- actions/github.ts
- github-job.tsx
- stripe-listen.mjs
- cv-ats.tsx
- manifests.ts
- mock.ts
- github/types.ts
- dashboard.tsx
- hero.tsx
- pg@^8.23.1
- read.ts
- keys.ts
- vitest
- eslint.config.mjs
- posthog-logs.ts
- website.tsx
- writer.test.ts
- account.tsx
- linkedin.ts
- application-emails.ts
- frames.ts
- readiness-trend.tsx
- ui-prefs.ts

## God Nodes (most connected - your core abstractions)
1. `react` - 72 edges
2. `useAppState()` - 68 edges
3. `db()` - 58 edges
4. `next` - 52 edges
5. `lucide-react` - 46 edges
6. `notify()` - 42 edges
7. `loadState()` - 27 edges
8. `atsReport()` - 27 edges
9. `vitest` - 26 edges
10. `Profile` - 25 edges

## Surprising Connections (you probably didn't know these)
- `9. Pricing and plans (for feature gating)` --references--> `can()`  [INFERRED]
  plan.md → lib/core/plans.ts
- `15. Decision log` --references--> `saveAppState()`  [INFERRED]
  plan.md → app/actions/state.ts
- `6.2 CV builder (PDF) + ATS checker` --references--> `Education`  [INFERRED]
  plan.md → lib/core/types.ts
- `6.2 CV builder (PDF) + ATS checker` --references--> `Experience`  [INFERRED]
  plan.md → lib/core/types.ts
- `Page()` --calls--> `DashboardScreen()`  [EXTRACTED]
  app/(app)/dashboard/page.tsx → components/app/screens/dashboard.tsx

## Import Cycles
- None detected.

## Communities (73 total, 5 thin omitted)

### Community 0 - "state/github.ts"
Cohesion: 0.13
Nodes (33): ConnectGithub(), applyApproved(), approveAll(), call(), connectGithub(), disconnectGithub(), finishScan(), generateOne() (+25 more)

### Community 1 - "modules.tsx"
Cohesion: 0.25
Nodes (16): Bar(), Chip(), ConsistencyMock(), CoverLetterMock(), CvMock(), DocumentsMock(), GithubMock(), Keyword() (+8 more)

### Community 2 - "github.test.ts"
Cohesion: 0.17
Nodes (15): deriveFileFacts(), facts(), NOW, repo(), describeApplyError(), DESCRIPTION_MAX, MAX_TOPICS, mergeTopics() (+7 more)

### Community 3 - "profile.tsx"
Cohesion: 0.09
Nodes (40): metadata, Page(), metadata, Page(), OnboardingScreen(), OnboardingSteps(), roles, steps (+32 more)

### Community 4 - "plan.md — Launchpad: Job-Ready Platform for CS Graduates"
Cohesion: 0.04
Nodes (45): 0. How to work on this project (agent rules), 10. Quality bar, 11. Known constraints (do not try to work around them), 12. Build phases and task checklist, 13. Success metrics (instrument from Phase 1), 14. Open questions (ask the owner; do not assume), 15. Decision log, 16. References (+37 more)

### Community 5 - "app-shell.tsx"
Cohesion: 0.12
Nodes (29): AppLayout(), AppShell(), BottomBar(), isActive(), MoreSheet(), Readiness(), ReviewButton(), Sidebar() (+21 more)

### Community 6 - "server/state.ts"
Cohesion: 0.09
Nodes (30): BIO_STATUS, record(), SaveError, saveLetter(), saveProfile(), saveState(), strings(), toProposal() (+22 more)

### Community 7 - "package.json"
Cohesion: 0.09
Nodes (29): devDependencies, husky@^9.1.7, lint-staged@^17.6.0, prettier@^3.10.1, prettier-plugin-tailwindcss@^0.8.1, @prisma/prisma7@^7.10.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3 (+21 more)

### Community 8 - "banner.ts"
Cohesion: 0.19
Nodes (32): arrow(), Block, blueprint(), boldShapes(), code(), contour(), DESIGNS, Draw (+24 more)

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
Cohesion: 0.32
Nodes (9): played, centre(), HeroMotion(), attachMagnetic(), attachTilt(), belowFold(), ScrollMotion(), gsap (+1 more)

### Community 13 - "github.tsx"
Cohesion: 0.17
Nodes (21): metadata, Page(), changeSummary(), Filter, FinishedActions(), GithubScreen(), GithubSettings(), Journey() (+13 more)

### Community 14 - "actions/documents.ts"
Cohesion: 0.18
Nodes (22): checkFile(), confirmUpload(), documentLink(), EXTENSION, prepareUpload(), Problem, refreshed(), removeDocument() (+14 more)

### Community 15 - "jobs.tsx"
Cohesion: 0.10
Nodes (35): metadata, Page(), JobTab, LetterEditor(), MatchMeter(), STATUS_DOT, STATUS_TONE, StatusBadge() (+27 more)

### Community 16 - "app/ui.tsx"
Cohesion: 0.05
Nodes (81): AiResult, chooseAi(), chooseAiModel(), KeyResult, removeAiKey(), run(), saveAiKey(), vendor (+73 more)

### Community 21 - "next"
Cohesion: 0.09
Nodes (40): GET(), GET(), LogInPage(), metadata, metadata, SignUpPage(), accountOf(), explain() (+32 more)

### Community 22 - "github-selectors.ts"
Cohesion: 0.21
Nodes (16): BioRow(), RepoList(), auditAccount(), auditRepo(), prioritise(), demoNow(), PRERENDER_NOW, bioWorthProposing() (+8 more)

### Community 23 - "core.test.ts"
Cohesion: 0.14
Nodes (21): checkCv(), ConsistencyIssue, EXACT, FIELD_LABELS, findIssues(), normalise(), same(), Source (+13 more)

### Community 24 - "review.tsx"
Cohesion: 0.11
Nodes (28): inline(), Markdown(), acceptLabel(), CONFIDENCE_TONE, Finished(), OpenOptions, ProposalDetails(), ReviewApi (+20 more)

### Community 25 - "linkedin-photo.tsx"
Cohesion: 0.11
Nodes (30): ColourPicker(), ADJUSTMENTS, AdjustPanel(), BackgroundPanel(), clamp(), CropViewport(), EditorBody(), FilterPanel() (+22 more)

### Community 26 - "linkedin.tsx"
Cohesion: 0.13
Nodes (29): metadata, Page(), FIELD_NAMES, LIMITS, LinkedinScreen(), BannerCanvas(), BannerTool(), FALLBACK_FONTS (+21 more)

### Community 27 - "writer.ts"
Cohesion: 0.12
Nodes (27): jobAdFromText(), JOB_AD_SYSTEM_PROMPT, LETTER_SYSTEM_PROMPT, letterMessage(), LINKEDIN_SYSTEM_PROMPT, linkedinMessage(), numbersFeedback(), REPO_OUTPUT_FORMAT (+19 more)

### Community 28 - "dependencies"
Cohesion: 0.06
Nodes (33): dependencies, @anthropic-ai/sdk@1.6.0, docx@9.16.0, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.73.0, next@16.4.6, @opentelemetry/api-logs@^0.223.0 (+25 more)

### Community 29 - "scripts"
Cohesion: 0.12
Nodes (16): scripts, ai:check, build, db:deploy, db:migrate, db:studio, dev, format (+8 more)

### Community 30 - "documents.tsx"
Cohesion: 0.20
Nodes (19): DocumentResult, metadata, Page(), DocumentsScreen(), DemoNote(), ACCEPTED, Compressed, compressForUpload() (+11 more)

### Community 31 - "github-repo.tsx"
Cohesion: 0.14
Nodes (24): Pager(), HealthMeter(), missingParts(), MissingTags(), pageItems(), relativeTime(), STATUS, StatusBadge() (+16 more)

### Community 32 - "templates.tsx"
Cohesion: 0.10
Nodes (51): failure(), POST(), GET(), link(), page(), SAMPLES, SUPABASE, codeEmail() (+43 more)

### Community 33 - "service.ts"
Cohesion: 0.15
Nodes (34): applyScanFilters(), isTooThin(), validateDraft(), can(), db(), githubClient(), toBase64(), listOwnedRepos() (+26 more)

### Community 34 - "portrait.ts"
Cohesion: 0.09
Nodes (39): Adjustments, applyLook(), FilterId, isNeutral(), Look, lookFor(), NEUTRAL, NO_ADJUSTMENTS (+31 more)

### Community 35 - "app/page.tsx"
Cohesion: 0.28
Nodes (12): Home(), MobileAccount(), MobileAuthLinks(), Evaluation(), exampleAreas, exampleScore, points, FinalCta() (+4 more)

### Community 36 - "copy-mediapipe.mjs"
Cohesion: 0.17
Nodes (6): from, root, to, env, events, listen

### Community 37 - "state/types.ts"
Cohesion: 0.14
Nodes (15): DEFAULT_SCAN_SETTINGS, PlannedCall, emptyGithub(), emptyProfile(), emptyState(), ApplicationEvent, ApplyRun, ChangeStatus (+7 more)

### Community 38 - "next"
Cohesion: 0.15
Nodes (16): geistMono, metadata, nohemi, columns, MarqueeGroup(), SiteFooter(), buttonPrimary, buttonSecondary (+8 more)

### Community 39 - "site-header.tsx"
Cohesion: 0.17
Nodes (15): ContentItem, modules, principles, steps, Menu, menus, SiteHeader(), subscribeToScroll() (+7 more)

### Community 40 - "portfolio.ts"
Cohesion: 0.23
Nodes (12): generateMetadata(), instant, Page(), Props, avatarFromMetadata(), HOSTS, safeAvatarUrl(), PublicPortfolio (+4 more)

### Community 41 - "server/billing.ts"
Cohesion: 0.10
Nodes (36): BillingResult, BillingSlices, openBillingPortal(), origin(), refreshBilling(), run(), startCheckout(), flushPostHogLogsAfterResponse() (+28 more)

### Community 42 - "store.ts"
Cohesion: 0.24
Nodes (11): emit(), EMPTY, listeners, load(), pending, reloadAppState(), SERVER_STATUS, setStatus() (+3 more)

### Community 43 - "db.ts"
Cohesion: 0.18
Nodes (9): lin, cache, ssl(), twins, ensurePortfolioSlug(), portfolioBase(), portfolioSlug(), SLUG_PATTERN (+1 more)

### Community 44 - "evaluation.ts"
Cohesion: 0.25
Nodes (8): AREA_WEIGHTS, AreaId, AreaInput, AreaResult, clamp(), evaluate(), Evaluation, Fix

### Community 45 - "actions/ai.ts"
Cohesion: 0.33
Nodes (10): AiProblem, draftCoverLetter(), JobAdResult, LetterResult, readJobAd(), run(), writeLinkedinTexts(), startAiTurn() (+2 more)

### Community 46 - "cv-layout.ts"
Cohesion: 0.13
Nodes (32): metadata, Page(), CvDocument(), CV_COLOURS, CvPaper(), CvScreen(), DesignBar(), fileBase() (+24 more)

### Community 47 - "ats.ts"
Cohesion: 0.08
Nodes (46): ACTION_VERBS, ATS_CATEGORIES, AtsCategoryId, AtsJob, AtsReport, atsReport(), CATEGORY_WEIGHT, CLICHES (+38 more)

### Community 48 - "job-detail.tsx"
Cohesion: 0.16
Nodes (26): DetailsTab(), EmailsTab(), GenericDetail(), interviewLabel(), JobDetail(), KeyDates(), LetterTab(), PrepTab() (+18 more)

### Community 49 - "actions/state.ts"
Cohesion: 0.35
Nodes (8): deleteMyData(), saveAppState(), SaveResult, NotSignedIn, requireUser(), finishesOnboarding(), portfolioTag(), storageConfigured()

### Community 50 - "actions/github.ts"
Cohesion: 0.18
Nodes (19): ActionResult, applyApproved(), approveAll(), connectGithub(), disconnectGithub(), draftRepo(), finishScan(), GithubSlices (+11 more)

### Community 51 - "github-job.tsx"
Cohesion: 0.27
Nodes (16): activity(), JobChip(), JobPanel(), results(), SHORT, STEP_ICON, StepList(), timeLeft() (+8 more)

### Community 52 - "stripe-listen.mjs"
Cohesion: 0.25
Nodes (6): dotenv@^18.0.10, prisma@^7.10.1, dotenv, prisma, providers, shape

### Community 53 - "cv-ats.tsx"
Cohesion: 0.13
Nodes (22): AtsPanel(), CLOUD, FRAMEWORKS, IMPACT, IN_REVIEW, kindOf(), LANGUAGES, ScoreRing() (+14 more)

### Community 54 - "manifests.ts"
Cohesion: 0.45
Nodes (13): parseCargoToml(), parseComposerJson(), parseGemfile(), parseGoMod(), parseManifest(), parsePackageJson(), parsePom(), parsePubspec() (+5 more)

### Community 55 - "mock.ts"
Cohesion: 0.14
Nodes (17): DEP_TOPICS, draftRepoFromEvidence(), letterFromTemplates(), LetterInput, linkedinFromTemplates(), lowerFirst(), mockProvider, sentence() (+9 more)

### Community 56 - "github/types.ts"
Cohesion: 0.17
Nodes (14): DEPLOY_FILES, ENTRY_PATTERNS, issue(), NOISE, WEIGHTS, AccountAudit, Confidence, HygieneIssue (+6 more)

### Community 57 - "dashboard.tsx"
Cohesion: 0.16
Nodes (22): metadata, Page(), CountUp(), Applications(), CardHead(), CvTile(), DashboardScreen(), DateBlock() (+14 more)

### Community 58 - "hero.tsx"
Cohesion: 0.22
Nodes (6): Doc, docs, HeroArt(), PROFILE, Hero(), Line()

### Community 60 - "read.ts"
Cohesion: 0.20
Nodes (13): pickEntrypoints(), trimTree(), MANIFEST_FILES, fromBase64(), GithubClient, request(), GithubError, ApiRepo (+5 more)

### Community 61 - "keys.ts"
Cohesion: 0.15
Nodes (21): anthropicModels(), anthropicProvider(), describe(), ChatProvider, ChatRequest, ChatResult, geminiProvider(), KeyRefused (+13 more)

### Community 62 - "vitest"
Cohesion: 0.12
Nodes (13): ad(), NOW, decryptToken(), encryptToken(), key(), ada, grace, calls (+5 more)

### Community 63 - "eslint.config.mjs"
Cohesion: 0.25
Nodes (7): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint-config-prettier@^10.1.8, eslint, eslint-config-next, eslint-config-prettier

### Community 64 - "posthog-logs.ts"
Cohesion: 0.15
Nodes (11): register(), host, loggerProvider, posthogLogger, token, @opentelemetry/exporter-logs-otlp-http@^0.301.2, @opentelemetry/resources@^3.1.1, @opentelemetry/sdk-logs@^3.1.1 (+3 more)

### Community 65 - "website.tsx"
Cohesion: 0.25
Nodes (12): metadata, Page(), CopyButton(), ScreenMotion(), DEVICES, setWebsite(), TemplatePicker, WebsiteScreen() (+4 more)

### Community 66 - "writer.test.ts"
Cohesion: 0.19
Nodes (11): launchpadDescription(), launchpadProviders(), toAiSettings(), cleanLetter(), Answer, bothFree(), groqOnly(), helioJob (+3 more)

### Community 67 - "account.tsx"
Cohesion: 0.38
Nodes (7): Avatar(), Account(), AuthButtons(), UserAvatar(), getCurrentUser(), SessionUser, initials()

### Community 68 - "linkedin.ts"
Cohesion: 0.42
Nodes (7): factsFingerprint(), inventedNumbers(), line(), numbersIn(), period(), profileFacts(), writeLinkedin()

### Community 69 - "application-emails.ts"
Cohesion: 0.33
Nodes (9): applicationEmail(), day(), EmailKind, EMAILS, escape(), greeting(), interviewCalendar(), stamp() (+1 more)

### Community 70 - "frames.ts"
Cohesion: 0.22
Nodes (8): curvedText(), FRAME_COLOURS, FRAME_LABELS, FRAME_STYLES, FRAME_TEXT_MAX, FrameStyle, NO_FRAME, PhotoFrame

### Community 71 - "readiness-trend.tsx"
Cohesion: 0.43
Nodes (7): dayLabel(), momentLabel(), PAD, ReadinessTrend(), sameDay(), TrendPoint, trendPoints()

### Community 72 - "ui-prefs.ts"
Cohesion: 0.36
Nodes (7): current(), DEFAULTS, listeners, setUiPref(), subscribe(), UiPrefs, useUiPrefs()

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `state/github.ts`, `modules.tsx`, `profile.tsx`, `app-shell.tsx`, `package.json`, `scroll-motion.tsx`, `github.tsx`, `jobs.tsx`, `app/ui.tsx`, `next`, `review.tsx`, `linkedin-photo.tsx`, `linkedin.tsx`, `dependencies`, `documents.tsx`, `github-repo.tsx`, `templates.tsx`, `app/page.tsx`, `next`, `site-header.tsx`, `store.ts`, `cv-layout.ts`, `job-detail.tsx`, `github-job.tsx`, `cv-ats.tsx`, `dashboard.tsx`, `hero.tsx`, `website.tsx`, `account.tsx`, `readiness-trend.tsx`, `ui-prefs.ts`?**
  _High betweenness centrality (0.156) - this node is a cross-community bridge._
- **Should `state/github.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13363363363363365 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `profile.tsx`, `app-shell.tsx`, `package.json`, `react`, `github.tsx`, `jobs.tsx`, `app/ui.tsx`, `review.tsx`, `linkedin.tsx`, `dependencies`, `documents.tsx`, `github-repo.tsx`, `templates.tsx`, `next`, `portfolio.ts`, `server/billing.ts`, `cv-layout.ts`, `job-detail.tsx`, `actions/state.ts`, `github-job.tsx`, `cv-ats.tsx`, `dashboard.tsx`, `website.tsx`, `account.tsx`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `profile.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08787878787878788 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `react` to `state/github.ts`, `modules.tsx`, `profile.tsx`, `app-shell.tsx`, `package.json`, `github.tsx`, `jobs.tsx`, `app/ui.tsx`, `next`, `review.tsx`, `linkedin-photo.tsx`, `linkedin.tsx`, `dependencies`, `documents.tsx`, `github-repo.tsx`, `app/page.tsx`, `next`, `site-header.tsx`, `cv-layout.ts`, `job-detail.tsx`, `github-job.tsx`, `cv-ats.tsx`, `dashboard.tsx`, `website.tsx`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `plan.md — Launchpad: Job-Ready Platform for CS Graduates` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._
- **Should `app-shell.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12436974789915967 - nodes in this community are weakly interconnected._