# Graph Report - launchpad  (2026-12-08)

## Corpus Check
- 212 files · ~109,139 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .ttf 2, .example 1)

## Summary
- 1451 nodes · 4408 edges · 65 communities (60 shown, 5 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 21 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `50f42879`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- github.tsx
- modules.tsx
- jobs.tsx
- profile.tsx
- plan.md — Launchpad: Job-Ready Platform for CS Graduates
- app-shell.tsx
- server/state.ts
- package.json
- state/github.ts
- ci.yml
- compilerOptions
- react
- scroll-motion.tsx
- react
- next
- manifests.ts
- mock.ts
- .prettierrc.json
- AGENTS.md
- CLAUDE.md
- .claude/CLAUDE.md
- sign-in-methods.tsx
- selectors.ts
- github-run.ts
- cv.tsx
- linkedin.tsx
- service.ts
- writer.ts
- dependencies
- scripts
- compress.ts
- eslint.config.mjs
- templates.tsx
- github/types.ts
- actions/github.ts
- app/page.tsx
- github-repo.tsx
- writer.test.ts
- site.ts
- site-header.tsx
- portfolio.ts
- server/billing.ts
- store.ts
- fixtures.ts
- catalog.ts
- actions/ai.ts
- github-job.tsx
- read.ts
- notify
- actions/state.ts
- anthropic.ts
- hero-art.tsx
- stripe-listen.mjs
- portfolio-slug.ts
- login/page.tsx
- core/types.ts
- linkedin.ts
- state/documents.ts
- empty.ts
- DashboardScreen
- website.tsx
- state.db.test.ts
- vitest
- github/page.tsx
- resend

## God Nodes (most connected - your core abstractions)
1. `react` - 64 edges
2. `db()` - 58 edges
3. `useAppState()` - 51 edges
4. `next` - 51 edges
5. `lucide-react` - 42 edges
6. `notify()` - 34 edges
7. `loadState()` - 27 edges
8. `vitest` - 22 edges
9. `btn` - 21 edges
10. `ScreenMotion()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `9. Pricing and plans (for feature gating)` --references--> `can()`  [INFERRED]
  plan.md → lib/core/plans.ts
- `15. Decision log` --references--> `saveAppState()`  [INFERRED]
  plan.md → app/actions/state.ts
- `6.2 CV builder (PDF) + ATS checker` --references--> `Education`  [INFERRED]
  plan.md → lib/core/types.ts
- `6.2 CV builder (PDF) + ATS checker` --references--> `Experience`  [INFERRED]
  plan.md → lib/core/types.ts
- `AiSettingsSection()` --calls--> `useAppState()`  [EXTRACTED]
  components/app/ai-settings.tsx → lib/state/store.ts

## Import Cycles
- None detected.

## Communities (65 total, 5 thin omitted)

### Community 0 - "github.tsx"
Cohesion: 0.10
Nodes (25): ConnectGithub(), Filter, Journey(), JourneyStep, Pager(), HealthMeter(), missingParts(), MissingTags() (+17 more)

### Community 1 - "modules.tsx"
Cohesion: 0.28
Nodes (15): Bar(), Chip(), ConsistencyMock(), CoverLetterMock(), CvMock(), DocumentsMock(), GithubMock(), Keyword() (+7 more)

### Community 2 - "jobs.tsx"
Cohesion: 0.17
Nodes (22): metadata, Page(), AddJobAd(), GenericDetail(), Highlighted(), JobDetail(), JobsScreen(), LetterEditor() (+14 more)

### Community 3 - "profile.tsx"
Cohesion: 0.18
Nodes (22): metadata, Page(), AddButton(), categories, dates(), EducationFields(), ExperienceFields(), fromLines() (+14 more)

### Community 4 - "plan.md — Launchpad: Job-Ready Platform for CS Graduates"
Cohesion: 0.04
Nodes (45): 0. How to work on this project (agent rules), 10. Quality bar, 11. Known constraints (do not try to work around them), 12. Build phases and task checklist, 13. Success metrics (instrument from Phase 1), 14. Open questions (ask the owner; do not assume), 15. Decision log, 16. References (+37 more)

### Community 5 - "app-shell.tsx"
Cohesion: 0.06
Nodes (62): AppLayout(), metadata, Page(), AppShell(), BottomBar(), isActive(), MoreSheet(), Readiness() (+54 more)

### Community 6 - "server/state.ts"
Cohesion: 0.14
Nodes (21): RepoProposal, BIO_STATUS, record(), strings(), toProposal(), toRepoSummary(), Tx, DocSpec (+13 more)

### Community 7 - "package.json"
Cohesion: 0.09
Nodes (29): devDependencies, husky@^9.1.7, lint-staged@^17.6.0, prettier@^3.10.1, prettier-plugin-tailwindcss@^0.8.1, @prisma/prisma7@^7.10.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3 (+21 more)

### Community 8 - "state/github.ts"
Cohesion: 0.18
Nodes (20): ActionResult, applyApproved(), approveAll(), call(), connectGithub(), disconnectGithub(), finishScan(), generateOne() (+12 more)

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

### Community 13 - "react"
Cohesion: 0.09
Nodes (30): inline(), Markdown(), CountUp(), played, acceptLabel(), CONFIDENCE_TONE, Finished(), OpenOptions (+22 more)

### Community 14 - "next"
Cohesion: 0.05
Nodes (62): deleteMyData(), BillingResult, BillingSlices, openBillingPortal(), origin(), refreshBilling(), run(), startCheckout() (+54 more)

### Community 15 - "manifests.ts"
Cohesion: 0.40
Nodes (14): MANIFEST_FILES, parseCargoToml(), parseComposerJson(), parseGemfile(), parseGoMod(), parseManifest(), parsePackageJson(), parsePom() (+6 more)

### Community 16 - "mock.ts"
Cohesion: 0.13
Nodes (19): AiResult, DEP_TOPICS, draftRepoFromEvidence(), jobAdFromText(), letterFromTemplates(), LetterInput, linkedinFromTemplates(), lowerFirst() (+11 more)

### Community 21 - "sign-in-methods.tsx"
Cohesion: 0.29
Nodes (15): accountOf(), explain(), Identities, SignInMethods(), useLinkReturn(), AuthForm(), explain(), safeNext() (+7 more)

### Community 22 - "selectors.ts"
Cohesion: 0.06
Nodes (61): ACTION_VERBS, allBullets(), checkCv(), CvCheck, CvReport, datesValid(), startsWithActionVerb(), WEIGHT (+53 more)

### Community 23 - "github-run.ts"
Cohesion: 0.23
Nodes (17): BUSY, busyWith(), checkRepos(), drain(), emit(), finish(), JobKind, listeners (+9 more)

### Community 24 - "cv.tsx"
Cohesion: 0.15
Nodes (16): metadata, Page(), metadata, Page(), CvDocument(), CvOptions, defaultCvOptions, useReview() (+8 more)

### Community 25 - "linkedin.tsx"
Cohesion: 0.18
Nodes (14): metadata, Page(), BANNER_STYLES, download(), FIELD_NAMES, LIMITS, LinkedinScreen(), PHOTO_BACKGROUNDS (+6 more)

### Community 26 - "service.ts"
Cohesion: 0.15
Nodes (24): SessionUser, toBase64(), listOwnedRepos(), apply(), applyOne(), approveAll(), connectionFor(), disconnect() (+16 more)

### Community 27 - "writer.ts"
Cohesion: 0.12
Nodes (27): JOB_AD_SYSTEM_PROMPT, LETTER_SYSTEM_PROMPT, letterMessage(), LINKEDIN_SYSTEM_PROMPT, linkedinMessage(), numbersFeedback(), REPO_OUTPUT_FORMAT, buildRepoMessage() (+19 more)

### Community 28 - "dependencies"
Cohesion: 0.06
Nodes (34): dependencies, @anthropic-ai/sdk@1.6.0, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.73.0, next@16.4.6, @opentelemetry/api-logs@^0.223.0, @opentelemetry/exporter-logs-otlp-http@^0.301.2 (+26 more)

### Community 29 - "scripts"
Cohesion: 0.12
Nodes (16): scripts, ai:check, build, db:deploy, db:migrate, db:studio, dev, format (+8 more)

### Community 30 - "compress.ts"
Cohesion: 0.36
Nodes (9): ACCEPTED, Compressed, compressForUpload(), compressImage(), compressPdf(), keep(), smaller(), pdf-lib@^1.17.1 (+1 more)

### Community 31 - "eslint.config.mjs"
Cohesion: 0.25
Nodes (7): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint-config-prettier@^10.1.8, eslint, eslint-config-next, eslint-config-prettier

### Community 32 - "templates.tsx"
Cohesion: 0.10
Nodes (51): failure(), POST(), GET(), link(), page(), SAMPLES, SUPABASE, codeEmail() (+43 more)

### Community 33 - "github/types.ts"
Cohesion: 0.09
Nodes (32): auditAccount(), DEPLOY_FILES, ENTRY_PATTERNS, isTooThin(), NOISE, prioritise(), WEIGHTS, facts() (+24 more)

### Community 34 - "actions/github.ts"
Cohesion: 0.21
Nodes (17): applyApproved(), approveAll(), connectGithub(), disconnectGithub(), draftRepo(), finishScan(), GithubSlices, refreshed() (+9 more)

### Community 35 - "app/page.tsx"
Cohesion: 0.17
Nodes (19): Home(), Account(), AuthButtons(), MobileAccount(), MobileAuthLinks(), UserAvatar(), Evaluation(), exampleAreas (+11 more)

### Community 36 - "github-repo.tsx"
Cohesion: 0.21
Nodes (11): relativeTime(), useNow(), EvidencePane(), ProposalEditor(), RepoDetail(), Saving, SEVERITY, TABS (+3 more)

### Community 37 - "writer.test.ts"
Cohesion: 0.24
Nodes (8): launchpadProviders(), Answer, bothFree(), groqOnly(), helioJob, saved, Sent, sent

### Community 38 - "site.ts"
Cohesion: 0.15
Nodes (18): geistMono, metadata, nohemi, columns, MarqueeGroup(), SiteFooter(), buttonPrimary, buttonSecondary (+10 more)

### Community 39 - "site-header.tsx"
Cohesion: 0.18
Nodes (14): ContentItem, modules, principles, steps, Menu, menus, SiteHeader(), subscribeToScroll() (+6 more)

### Community 40 - "portfolio.ts"
Cohesion: 0.27
Nodes (10): generateMetadata(), instant, Page(), Props, avatarFromMetadata(), HOSTS, safeAvatarUrl(), PublicPortfolio (+2 more)

### Community 41 - "server/billing.ts"
Cohesion: 0.10
Nodes (33): flushPostHogLogsAfterResponse(), POST(), register(), Feature, FREE_LIMITS, planForStatus(), PlanId, PLANS (+25 more)

### Community 42 - "store.ts"
Cohesion: 0.13
Nodes (26): ReviewProvider(), BannerTool(), drawBanner(), OnboardingSteps(), roles, steps, set(), matchProfileValue() (+18 more)

### Community 43 - "fixtures.ts"
Cohesion: 0.23
Nodes (8): mockProvider, LinkedinSuggestions, linkedin, scanned(), JobAd, sampleJobAds, sampleProfile, sampleState()

### Community 44 - "catalog.ts"
Cohesion: 0.15
Nodes (10): bullets, education, experience, linkedinAiSchema, month, patchSchema, platformValues, profileSchema (+2 more)

### Community 45 - "actions/ai.ts"
Cohesion: 0.29
Nodes (16): AiProblem, draftCoverLetter(), JobAdResult, LetterResult, readJobAd(), run(), writeLinkedinTexts(), can() (+8 more)

### Community 46 - "github-job.tsx"
Cohesion: 0.18
Nodes (26): changeSummary(), FinishedActions(), GithubSettings(), activity(), JobChip(), JobPanel(), results(), SHORT (+18 more)

### Community 47 - "read.ts"
Cohesion: 0.25
Nodes (12): deriveFileFacts(), pickEntrypoints(), trimTree(), fromBase64(), GithubClient, ApiRepo, ApiUser, buildEvidence() (+4 more)

### Community 48 - "notify"
Cohesion: 0.11
Nodes (40): chooseAi(), chooseAiModel(), KeyResult, removeAiKey(), run(), saveAiKey(), vendor, AiSettingsSection() (+32 more)

### Community 49 - "actions/state.ts"
Cohesion: 0.31
Nodes (9): saveAppState(), SaveResult, finishesOnboarding(), portfolioTag(), SaveError, saveLetter(), saveProfile(), saveState() (+1 more)

### Community 50 - "anthropic.ts"
Cohesion: 0.15
Nodes (18): anthropicModels(), anthropicProvider(), describe(), ChatProvider, ChatRequest, ChatResult, geminiProvider(), KeyRefused (+10 more)

### Community 51 - "hero-art.tsx"
Cohesion: 0.22
Nodes (6): Doc, docs, HeroArt(), PROFILE, Hero(), Line()

### Community 52 - "stripe-listen.mjs"
Cohesion: 0.14
Nodes (9): dotenv@^18.0.10, prisma@^7.10.1, dotenv, prisma, providers, shape, env, events (+1 more)

### Community 53 - "portfolio-slug.ts"
Cohesion: 0.47
Nodes (5): ensurePortfolioSlug(), portfolioBase(), portfolioSlug(), SLUG_PATTERN, slugBase()

### Community 54 - "login/page.tsx"
Cohesion: 0.38
Nodes (5): LogInPage(), metadata, metadata, SignUpPage(), AuthShell()

### Community 55 - "core/types.ts"
Cohesion: 0.22
Nodes (9): Certification, Education, Experience, ExperienceLevel, Language, Project, Skill, SkillCategory (+1 more)

### Community 56 - "linkedin.ts"
Cohesion: 0.47
Nodes (7): factsFingerprint(), inventedNumbers(), line(), numbersIn(), period(), profileFacts(), writeLinkedin()

### Community 57 - "state/documents.ts"
Cohesion: 0.60
Nodes (5): formatBytes(), openDocument(), removeDocument(), succeeded(), uploadDocument()

### Community 58 - "empty.ts"
Cohesion: 0.38
Nodes (6): DEFAULT_SCAN_SETTINGS, ACCENT_COLOURS, emptyGithub(), emptyProfile(), emptyState(), GithubState

### Community 59 - "DashboardScreen"
Cohesion: 0.50
Nodes (4): metadata, Page(), AreaBar(), DashboardScreen()

### Community 60 - "website.tsx"
Cohesion: 0.26
Nodes (11): metadata, Page(), CopyButton(), ScreenMotion(), DEVICES, setWebsite(), TemplatePicker, WebsiteScreen() (+3 more)

### Community 61 - "state.db.test.ts"
Cohesion: 0.23
Nodes (9): githubClient(), request(), GithubError, connect(), decryptToken(), encryptToken(), key(), ada (+1 more)

### Community 62 - "vitest"
Cohesion: 0.14
Nodes (6): lin, cache, ssl(), twins, calls, vitest

### Community 63 - "github/page.tsx"
Cohesion: 0.67
Nodes (3): metadata, Page(), GithubScreen()

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `github.tsx`, `modules.tsx`, `jobs.tsx`, `profile.tsx`, `app-shell.tsx`, `package.json`, `react`, `scroll-motion.tsx`, `sign-in-methods.tsx`, `github-run.ts`, `cv.tsx`, `linkedin.tsx`, `dependencies`, `templates.tsx`, `app/page.tsx`, `github-repo.tsx`, `site.ts`, `site-header.tsx`, `store.ts`, `github-job.tsx`, `notify`, `hero-art.tsx`, `login/page.tsx`, `website.tsx`, `github/page.tsx`?**
  _High betweenness centrality (0.189) - this node is a cross-community bridge._
- **Should `github.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09747899159663866 - nodes in this community are weakly interconnected._
- **Why does `next` connect `site.ts` to `github.tsx`, `jobs.tsx`, `profile.tsx`, `app-shell.tsx`, `package.json`, `react`, `react`, `next`, `sign-in-methods.tsx`, `cv.tsx`, `linkedin.tsx`, `dependencies`, `templates.tsx`, `app/page.tsx`, `github-repo.tsx`, `portfolio.ts`, `server/billing.ts`, `store.ts`, `github-job.tsx`, `notify`, `actions/state.ts`, `login/page.tsx`, `DashboardScreen`, `website.tsx`, `github/page.tsx`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Should `plan.md — Launchpad: Job-Ready Platform for CS Graduates` be split into smaller, more focused modules?**
  _Cohesion score 0.0425531914893617 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `react` to `github.tsx`, `modules.tsx`, `jobs.tsx`, `profile.tsx`, `app-shell.tsx`, `package.json`, `react`, `sign-in-methods.tsx`, `cv.tsx`, `linkedin.tsx`, `dependencies`, `app/page.tsx`, `github-repo.tsx`, `site.ts`, `site-header.tsx`, `store.ts`, `github-job.tsx`, `notify`, `website.tsx`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `app-shell.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05707450444292549 - nodes in this community are weakly interconnected._
- **Should `server/state.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14333333333333334 - nodes in this community are weakly interconnected._