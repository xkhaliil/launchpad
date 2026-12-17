# Graph Report - launchpad  (2026-12-17)

## Corpus Check
- 314 files · ~195,403 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .ttf 2, .example 1)

## Summary
- 2252 nodes · 7077 edges · 93 communities (87 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 45 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `23849379`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- github-run.ts
- modules.tsx
- ai-settings.tsx
- profile.tsx
- plan.md — Launchpad: Job-Ready Platform for CS Graduates
- app-shell.tsx
- github.tsx
- package.json
- banner.ts
- ci.yml
- compilerOptions
- react
- scroll-motion.tsx
- [id]/page.tsx
- actions/documents.ts
- core/applications.ts
- store.ts
- .prettierrc.json
- AGENTS.md
- CLAUDE.md
- .claude/CLAUDE.md
- next
- (panel)/page.tsx
- report-fixes.test.ts
- review.tsx
- linkedin-photo.tsx
- linkedin-media.tsx
- writer.ts
- dependencies
- scripts
- documents.tsx
- actions/state.ts
- system/page.tsx
- service.ts
- portrait.ts
- jobs.tsx
- admin-hash.mjs
- server/state.ts
- landing/ui.tsx
- site-header.tsx
- server/auth.ts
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
- requireAdmin
- stripe-listen.mjs
- useAppState
- manifests.ts
- mock.ts
- github/types.ts
- dashboard.tsx
- hero.tsx
- cv-import.ts
- run.eval.ts
- keys.ts
- grade.ts
- eslint.config.mjs
- posthog-logs.ts
- react
- experiments.ts
- app/page.tsx
- activity/page.tsx
- cv-import.tsx
- react
- consent.ts
- compress.ts
- cv-prefs.ts
- application-emails.ts
- report-fixes.test.ts
- onboarding-data.test.ts
- frames.ts
- readiness-trend.tsx
- entries.ts
- terms/page.tsx
- core.test.ts
- github/page.tsx
- check-env.mjs
- RESULTS.md
- Launchpad
- 6. Module specifications
- core/types.ts
- 12. Build phases and task checklist
- Deploying to Vercel
- 1. Product summary
- 4. Tech stack (decided — ask before changing)
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `react` - 98 edges
2. `next` - 79 edges
3. `db()` - 78 edges
4. `useAppState()` - 70 edges
5. `lucide-react` - 68 edges
6. `notify()` - 44 edges
7. `vitest` - 37 edges
8. `Profile` - 32 edges
9. `btn` - 30 edges
10. `loadState()` - 29 edges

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

## Communities (93 total, 6 thin omitted)

### Community 0 - "github-run.ts"
Cohesion: 0.09
Nodes (56): changeSummary(), ConnectGithub(), FinishedActions(), GithubSettings(), activity(), JobChip(), JobPanel(), results() (+48 more)

### Community 1 - "modules.tsx"
Cohesion: 0.25
Nodes (16): Bar(), Chip(), ConsistencyMock(), CoverLetterMock(), CvMock(), DocumentsMock(), GithubMock(), Keyword() (+8 more)

### Community 2 - "ai-settings.tsx"
Cohesion: 0.15
Nodes (30): chooseAi(), chooseAiModel(), KeyResult, removeAiKey(), run(), saveAiKey(), vendor, AiSettingsSection() (+22 more)

### Community 3 - "profile.tsx"
Cohesion: 0.15
Nodes (27): metadata, Page(), ImportCvButton(), ListField(), AddButton(), categories, dates(), EducationFields() (+19 more)

### Community 4 - "plan.md — Launchpad: Job-Ready Platform for CS Graduates"
Cohesion: 0.13
Nodes (15): 0. How to work on this project (agent rules), 10. Quality bar, 11. Known constraints (do not try to work around them), 13. Success metrics (instrument from Phase 1), 14. Open questions (ask the owner; do not assume), 15. Decision log, 16. References, 2. The eight modules (overview) (+7 more)

### Community 5 - "app-shell.tsx"
Cohesion: 0.06
Nodes (62): AppLayout(), AppShell(), BottomBar(), isActive(), MoreSheet(), Readiness(), ReviewButton(), Sidebar() (+54 more)

### Community 6 - "github.tsx"
Cohesion: 0.09
Nodes (53): BioRow(), Filter, JourneyStep, Pager(), HealthMeter(), missingParts(), MissingTags(), pageItems() (+45 more)

### Community 7 - "package.json"
Cohesion: 0.09
Nodes (31): devDependencies, husky@^9.1.7, lint-staged@^17.6.0, prettier@^3.10.1, prettier-plugin-tailwindcss@^0.8.1, @prisma/prisma7@^7.10.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3 (+23 more)

### Community 8 - "banner.ts"
Cohesion: 0.21
Nodes (31): arrow(), Block, blueprint(), boldShapes(), code(), contour(), DESIGNS, Draw (+23 more)

### Community 9 - "ci.yml"
Cohesion: 0.10
Nodes (20): env, name, runs-on, steps, concurrency, cancel-in-progress, group, NEXT_TELEMETRY_DISABLED (+12 more)

### Community 10 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 11 - "react"
Cohesion: 0.10
Nodes (49): AuroraSite(), BentoSite(), Tile(), EditorialSite(), Section(), bricolage, fraunces, instrumentSerif (+41 more)

### Community 12 - "scroll-motion.tsx"
Cohesion: 0.40
Nodes (8): centre(), HeroMotion(), attachMagnetic(), attachTilt(), belowFold(), ScrollMotion(), gsap, @gsap/react

### Community 13 - "[id]/page.tsx"
Cohesion: 0.15
Nodes (29): AdminExperimentsPage(), Experiments(), metadata, share(), VARIANTS, verdict(), AdminRevenuePage(), metadata (+21 more)

### Community 14 - "actions/documents.ts"
Cohesion: 0.16
Nodes (24): deleteMyData(), checkFile(), confirmUpload(), documentLink(), EXTENSION, prepareUpload(), Problem, refreshed() (+16 more)

### Community 15 - "core/applications.ts"
Cohesion: 0.16
Nodes (19): mockProvider, adFacts(), dayFrom(), daysUntil(), FOLLOW_UP_AFTER, MONTHS, newApplication(), NextStep (+11 more)

### Community 16 - "store.ts"
Cohesion: 0.08
Nodes (44): BillingResult, metadata, Page(), longDate(), PlanSection(), Row(), Section(), SettingsScreen() (+36 more)

### Community 21 - "next"
Cohesion: 0.06
Nodes (61): adminLogin(), adminLogout(), log(), LoginState, safeNext(), visitor(), wait(), AdminLoginPage() (+53 more)

### Community 22 - "(panel)/page.tsx"
Cohesion: 0.16
Nodes (20): AdminOverviewPage(), metadata, Overview(), RangePicker(), STATUS, dayLabel(), niceMax(), SignupsChart() (+12 more)

### Community 23 - "report-fixes.test.ts"
Cohesion: 0.12
Nodes (18): ConsistencyField, ConsistencyIssue, EXACT, FIELD_LABELS, normalise(), plain(), same(), Source (+10 more)

### Community 24 - "review.tsx"
Cohesion: 0.15
Nodes (20): inline(), Markdown(), CountUp(), acceptLabel(), CONFIDENCE_TONE, Finished(), OpenOptions, ProposalDetails() (+12 more)

### Community 25 - "linkedin-photo.tsx"
Cohesion: 0.11
Nodes (33): ColourPicker(), useBannerFonts(), ADJUSTMENTS, AdjustPanel(), BackgroundPanel(), clamp(), CropViewport(), EditorBody() (+25 more)

### Community 26 - "linkedin-media.tsx"
Cohesion: 0.15
Nodes (17): BannerCanvas(), FALLBACK_FONTS, PHOTO_SPOT, shortLink(), useBannerContent(), ProfileTop(), BANNER_DESIGNS, BANNER_HEIGHT (+9 more)

### Community 27 - "writer.ts"
Cohesion: 0.08
Nodes (36): CV_SYSTEM_PROMPT, JOB_AD_SYSTEM_PROMPT, LETTER_SYSTEM_PROMPT, letterMessage(), LINKEDIN_SYSTEM_PROMPT, linkedinMessage(), numbersFeedback(), REPO_OUTPUT_FORMAT (+28 more)

### Community 28 - "dependencies"
Cohesion: 0.06
Nodes (35): dependencies, @anthropic-ai/sdk@1.6.0, docx@9.16.0, fflate@0.8.4, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.73.0, next@16.4.6 (+27 more)

### Community 29 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, admin:hash, ai:check, build, db:deploy, db:migrate, db:studio, dev (+10 more)

### Community 30 - "documents.tsx"
Cohesion: 0.29
Nodes (12): DocumentResult, metadata, Page(), DocumentsScreen(), DemoNote(), Disclosure(), formatBytes(), DOCUMENTS_BUCKET (+4 more)

### Community 31 - "actions/state.ts"
Cohesion: 0.15
Nodes (18): save(), saveAppState(), SaveResult, GET(), load(), generateMetadata(), instant, Page() (+10 more)

### Community 32 - "system/page.tsx"
Cohesion: 0.18
Nodes (18): AdminSystemPage(), Health(), metadata, System(), Usage(), Refresh(), summary(), formatBytes() (+10 more)

### Community 33 - "service.ts"
Cohesion: 0.10
Nodes (46): applyScanFilters(), isTooThin(), pickEntrypoints(), trimTree(), can(), db(), fromBase64(), GithubClient (+38 more)

### Community 34 - "portrait.ts"
Cohesion: 0.09
Nodes (39): Adjustments, applyLook(), FilterId, isNeutral(), Look, lookFor(), NEUTRAL, NO_ADJUSTMENTS (+31 more)

### Community 35 - "jobs.tsx"
Cohesion: 0.15
Nodes (17): metadata, Page(), JobTab, MatchMeter(), STATUS_DOT, STATUS_TONE, StatusBadge(), AddJobAd() (+9 more)

### Community 36 - "admin-hash.mjs"
Cohesion: 0.06
Nodes (26): args, emailAt, file, hash, hidden(), newSecret, readPassword(), salt (+18 more)

### Community 37 - "server/state.ts"
Cohesion: 0.07
Nodes (49): DEFAULT_SCAN_SETTINGS, RepoProposal, toAiSettings(), BIO_STATUS, loadState(), record(), SaveError, saveLetter() (+41 more)

### Community 38 - "landing/ui.tsx"
Cohesion: 0.10
Nodes (28): geistMono, metadata, nohemi, metadata, NotFound(), CookieSettingsButton(), exampleAreas, exampleScore (+20 more)

### Community 39 - "site-header.tsx"
Cohesion: 0.24
Nodes (10): ContentItem, modules, principles, steps, Menu, menus, SiteHeader(), subscribeToScroll() (+2 more)

### Community 40 - "server/auth.ts"
Cohesion: 0.14
Nodes (20): BillingSlices, openBillingPortal(), origin(), refreshBilling(), run(), startCheckout(), GET(), SessionUser (+12 more)

### Community 41 - "server/billing.ts"
Cohesion: 0.06
Nodes (79): failure(), POST(), GET(), link(), page(), SAMPLES, SUPABASE, flushPostHogLogsAfterResponse() (+71 more)

### Community 42 - "admin/data.ts"
Cohesion: 0.09
Nodes (35): GET(), AdminUsersPage(), link(), metadata, Plan(), Score(), Users(), UserFilters() (+27 more)

### Community 43 - "db.ts"
Cohesion: 0.09
Nodes (17): ids, lin, cache, ssl(), decryptToken(), encryptToken(), key(), twins (+9 more)

### Community 44 - "selectors.ts"
Cohesion: 0.15
Nodes (22): checkCv(), findIssues(), profile, findCliches(), wordCount(), AREA_WEIGHTS, AreaId, AreaInput (+14 more)

### Community 45 - "actions/ai.ts"
Cohesion: 0.31
Nodes (13): AiProblem, CvResult, draftCoverLetter(), JobAdResult, LetterResult, readCv(), readJobAd(), run() (+5 more)

### Community 46 - "cv-layout.ts"
Cohesion: 0.17
Nodes (23): CvDocument(), AtsReport, contactParts(), CV_TEMPLATES, CvOptions, cvPlainText(), CvSectionId, CvTemplate (+15 more)

### Community 47 - "ats.ts"
Cohesion: 0.10
Nodes (30): ACTION_VERBS, ATS_CATEGORIES, AtsCategoryId, AtsJob, atsReport(), CATEGORY_WEIGHT, CLICHES, cliches() (+22 more)

### Community 48 - "job-detail.tsx"
Cohesion: 0.19
Nodes (25): DetailsTab(), EmailsTab(), GenericDetail(), interviewLabel(), JobDetail(), KeyDates(), LetterTab(), PrepTab() (+17 more)

### Community 49 - "onboarding.tsx"
Cohesion: 0.10
Nodes (34): metadata, Page(), Combobox(), ComboOption, Highlight(), HeadlineField(), LocationField(), PLACE_ICON (+26 more)

### Community 50 - "actions/github.ts"
Cohesion: 0.19
Nodes (18): ActionResult, applyApproved(), approveAll(), connectGithub(), disconnectGithub(), draftRepo(), finishScan(), GithubSlices (+10 more)

### Community 51 - "requireAdmin"
Cohesion: 0.25
Nodes (11): AdminPanelLayout(), metadata, AdminAccount(), AdminFrame(), CurrentLinks(), isActive(), Links(), NAV (+3 more)

### Community 52 - "stripe-listen.mjs"
Cohesion: 0.22
Nodes (6): dotenv@^18.0.10, prisma@^7.10.1, dotenv, prisma, providers, shape

### Community 53 - "useAppState"
Cohesion: 0.12
Nodes (25): metadata, Page(), AtsPanel(), CLOUD, FRAMEWORKS, IMPACT, IN_REVIEW, kindOf() (+17 more)

### Community 54 - "manifests.ts"
Cohesion: 0.40
Nodes (14): MANIFEST_FILES, parseCargoToml(), parseComposerJson(), parseGemfile(), parseGoMod(), parseManifest(), parsePackageJson(), parsePom() (+6 more)

### Community 55 - "mock.ts"
Cohesion: 0.13
Nodes (20): AiResult, DEP_TOPICS, draftRepoFromEvidence(), jobAdFromText(), letterFromTemplates(), LetterInput, linkedinFromTemplates(), lowerFirst() (+12 more)

### Community 56 - "github/types.ts"
Cohesion: 0.10
Nodes (28): DEPLOY_FILES, ENTRY_PATTERNS, issue(), NOISE, WEIGHTS, facts(), NOW, repo() (+20 more)

### Community 57 - "dashboard.tsx"
Cohesion: 0.18
Nodes (22): metadata, Page(), Applications(), CardHead(), CvTile(), DashboardScreen(), DateBlock(), Empty() (+14 more)

### Community 58 - "hero.tsx"
Cohesion: 0.26
Nodes (8): StartButton(), StartLink(), Doc, docs, HeroArt(), PROFILE, Hero(), Line()

### Community 59 - "cv-import.ts"
Cohesion: 0.18
Nodes (23): clean(), cvFromText(), emptyImport(), escape(), findLinks(), findPhone(), findSkills(), groundImport() (+15 more)

### Community 60 - "run.eval.ts"
Cohesion: 0.12
Nodes (14): ADS, bo, CASES, EvalCase, luca, sara, Check, costOf() (+6 more)

### Community 61 - "keys.ts"
Cohesion: 0.09
Nodes (31): anthropicModels(), anthropicProvider(), describe(), ChatProvider, ChatRequest, ChatResult, geminiProvider(), KeyRefused (+23 more)

### Community 62 - "grade.ts"
Cohesion: 0.20
Nodes (18): CLICHES, clichesIn(), gradeJobAd(), gradeLetter(), gradeLinkedin(), normalise(), sameValue(), filler (+10 more)

### Community 63 - "eslint.config.mjs"
Cohesion: 0.25
Nodes (7): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint-config-prettier@^10.1.8, eslint, eslint-config-next, eslint-config-prettier

### Community 64 - "posthog-logs.ts"
Cohesion: 0.15
Nodes (11): register(), host, loggerProvider, posthogLogger, token, @opentelemetry/exporter-logs-otlp-http@^0.301.2, @opentelemetry/resources@^3.1.1, @opentelemetry/sdk-logs@^3.1.1 (+3 more)

### Community 65 - "react"
Cohesion: 0.09
Nodes (30): metadata, Page(), metadata, Page(), CopyButton(), played, ScreenMotion(), FIELD_NAMES (+22 more)

### Community 66 - "experiments.ts"
Cohesion: 0.19
Nodes (15): Arm, bucket(), compareArms(), Comparison, FlagSetting, flagSetting(), fnv1a(), inExperiment() (+7 more)

### Community 67 - "app/page.tsx"
Cohesion: 0.32
Nodes (14): Home(), Account(), AuthButtons(), FinalButtons(), FinalLinks(), MobileAccount(), MobileAuthLinks(), Evaluation() (+6 more)

### Community 68 - "activity/page.tsx"
Cohesion: 0.27
Nodes (12): ActivityPage(), AdminActivityPage(), metadata, RESULT, ACTIVITY_KINDS, ActivityList(), ICON, Empty() (+4 more)

### Community 69 - "cv-import.tsx"
Cohesion: 0.19
Nodes (17): CvImporter(), DateField(), Entry(), fromLines(), lines(), Phase, Pick(), Reading() (+9 more)

### Community 70 - "react"
Cohesion: 0.24
Nodes (7): Choice, Avatar(), AccountMenu(), nextConfig, lucide-react, next, react

### Community 71 - "consent.ts"
Cohesion: 0.27
Nodes (12): RootLayout(), ConsentBanner(), apply(), askConsent(), Consent, emit(), listeners, readConsent() (+4 more)

### Community 72 - "compress.ts"
Cohesion: 0.36
Nodes (9): ACCEPTED, Compressed, compressForUpload(), compressImage(), compressPdf(), keep(), smaller(), pdf-lib@^1.17.1 (+1 more)

### Community 73 - "cv-prefs.ts"
Cohesion: 0.36
Nodes (9): current(), CvPrefs, DEFAULTS, listeners, save(), setAtsTarget(), setCvMarks(), setCvOptions() (+1 more)

### Community 74 - "application-emails.ts"
Cohesion: 0.33
Nodes (8): applicationEmail(), day(), EmailKind, EMAILS, escape(), greeting(), interviewCalendar(), stamp()

### Community 75 - "report-fixes.test.ts"
Cohesion: 0.28
Nodes (5): deriveFileFacts(), repo(), linkedin, scanned(), sampleState()

### Community 76 - "onboarding-data.test.ts"
Cohesion: 0.25
Nodes (13): GET(), load(), index, labels(), sample, Entry, makeEntry(), PlaceData (+5 more)

### Community 77 - "frames.ts"
Cohesion: 0.22
Nodes (8): curvedText(), FRAME_COLOURS, FRAME_LABELS, FRAME_STYLES, FRAME_TEXT_MAX, FrameStyle, NO_FRAME, PhotoFrame

### Community 78 - "readiness-trend.tsx"
Cohesion: 0.43
Nodes (7): dayLabel(), momentLabel(), PAD, ReadinessTrend(), sameDay(), TrendPoint, trendPoints()

### Community 79 - "entries.ts"
Cohesion: 0.64
Nodes (7): empty(), isBlankCertification(), isBlankEducation(), isBlankExperience(), isBlankProject(), noLines(), withoutBlankEntries()

### Community 80 - "terms/page.tsx"
Cohesion: 0.49
Nodes (7): metadata, PrivacyPage(), metadata, TermsPage(), Contact(), LegalPage(), operator()

### Community 81 - "core.test.ts"
Cohesion: 0.17
Nodes (18): cleanTitle(), name(), BEHAVIOURAL, Evidence, evidenceLines(), InterviewPrep, interviewPrep(), PrepQuestion (+10 more)

### Community 82 - "github/page.tsx"
Cohesion: 0.67
Nodes (3): metadata, Page(), GithubScreen()

### Community 83 - "check-env.mjs"
Cohesion: 0.20
Nodes (9): admin, adminSet, appUrl, database, env(), errors, key, notes (+1 more)

### Community 85 - "Launchpad"
Cohesion: 0.18
Nodes (9): Admin panel, CI, Credits, Experiments, service levels and AI evals, Getting started, Git hooks, How the app works, Launchpad (+1 more)

### Community 86 - "6. Module specifications"
Cohesion: 0.20
Nodes (10): 6.0 Shared rules for all AI generation, 6.1 GitHub profile manager (built on gitms), 6.3 Cover letter, 6.4 Generic and tailored versions, 6.5 LinkedIn studio, 6.6 Personal website, 6.7 Documents pack, 6.8 Consistency checker (+2 more)

### Community 88 - "core/types.ts"
Cohesion: 0.12
Nodes (18): CATEGORIES, CATEGORY_OF, DEGREES, FIELDS_OF_STUDY, KNOWN_SKILLS, LEVEL_WORD, POPULAR_ROLES, Role (+10 more)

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
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `github-run.ts`, `modules.tsx`, `ai-settings.tsx`, `profile.tsx`, `app-shell.tsx`, `github.tsx`, `package.json`, `react`, `scroll-motion.tsx`, `[id]/page.tsx`, `store.ts`, `next`, `(panel)/page.tsx`, `review.tsx`, `linkedin-photo.tsx`, `linkedin-media.tsx`, `dependencies`, `documents.tsx`, `system/page.tsx`, `jobs.tsx`, `landing/ui.tsx`, `site-header.tsx`, `server/auth.ts`, `server/billing.ts`, `admin/data.ts`, `cv-layout.ts`, `job-detail.tsx`, `onboarding.tsx`, `requireAdmin`, `useAppState`, `dashboard.tsx`, `hero.tsx`, `react`, `app/page.tsx`, `activity/page.tsx`, `cv-import.tsx`, `consent.ts`, `cv-prefs.ts`, `readiness-trend.tsx`, `terms/page.tsx`, `github/page.tsx`?**
  _High betweenness centrality (0.169) - this node is a cross-community bridge._
- **Should `github-run.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08531073446327683 - nodes in this community are weakly interconnected._
- **Why does `next` connect `react` to `github-run.ts`, `ai-settings.tsx`, `profile.tsx`, `app-shell.tsx`, `github.tsx`, `package.json`, `react`, `[id]/page.tsx`, `actions/documents.ts`, `store.ts`, `next`, `(panel)/page.tsx`, `review.tsx`, `dependencies`, `documents.tsx`, `actions/state.ts`, `system/page.tsx`, `jobs.tsx`, `server/state.ts`, `landing/ui.tsx`, `server/auth.ts`, `server/billing.ts`, `admin/data.ts`, `job-detail.tsx`, `onboarding.tsx`, `requireAdmin`, `useAppState`, `dashboard.tsx`, `react`, `app/page.tsx`, `activity/page.tsx`, `consent.ts`, `onboarding-data.test.ts`, `terms/page.tsx`, `github/page.tsx`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Should `plan.md — Launchpad: Job-Ready Platform for CS Graduates` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `plan.md — Launchpad: Job-Ready Platform for CS Graduates` connect `plan.md — Launchpad: Job-Ready Platform for CS Graduates` to `Launchpad`, `6. Module specifications`, `12. Build phases and task checklist`, `1. Product summary`, `4. Tech stack (decided — ask before changing)`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Should `app-shell.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05621621621621622 - nodes in this community are weakly interconnected._
- **Should `github.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0912568306010929 - nodes in this community are weakly interconnected._