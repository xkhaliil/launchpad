import type { Prisma } from "@/generated/prisma/client";
import { bucketScores, fillDays } from "@/lib/core/admin-metrics";
import { cleanTitle } from "@/lib/core/applications";
import { PRO_PRICE } from "@/lib/core/plans";
import {
  compareArms,
  flagSetting,
  ONBOARDING_LENGTH,
  type OnboardingVariant,
  onboardingVariant,
} from "@/lib/core/experiments";
import { judge, SLO_WINDOW_DAYS, SLOS } from "@/lib/core/slo";
import { db } from "@/lib/server/db";
import { supabaseEnv } from "@/lib/supabase/env";

/*
 * Everything the admin panel shows, read with Prisma on the server. Only
 * the admin pages call this (after requireAdmin). Nothing here writes, and
 * no secret (tokens, keys) is ever selected.
 */

const DAY = 86_400_000;

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

export function toRange(value: unknown): Range {
  const number = Number(value);
  return (RANGES as readonly number[]).includes(number)
    ? (number as Range)
    : 30;
}

/** Stripe statuses that pay. */
const PAYING = ["active", "trialing"];

type Named = { email: string; profile: { fullName: string } | null };

export function displayName(user: Named): string {
  return user.profile?.fullName.trim() || user.email.split("@")[0];
}

const named = {
  id: true,
  email: true,
  avatarUrl: true,
  profile: { select: { fullName: true } },
} as const;

/* ------------------------------------------------------------ overview --- */

export async function overview(range: Range, now = new Date()) {
  const prisma = db();
  const since = new Date(now.getTime() - range * DAY);
  const previous = new Date(now.getTime() - 2 * range * DAY);
  const week = new Date(now.getTime() - 7 * DAY);
  // The chart's first day, from midnight (UTC).
  const firstDay = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) -
      (range - 1) * DAY,
  );

  const [
    users,
    newUsers,
    newUsersBefore,
    onboarded,
    activeWeek,
    activeRange,
    paying,
    cancelling,
    pro,
    builtProfile,
    github,
    tracking,
    published,
    applications,
    newApplications,
    byStatus,
    signupRows,
    latestScores,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.user.count({ where: { createdAt: { gte: previous, lt: since } } }),
    prisma.user.count({ where: { onboardingDone: true } }),
    prisma.user.count({ where: { lastSeenAt: { gte: week } } }),
    prisma.user.count({ where: { lastSeenAt: { gte: since } } }),
    prisma.user.count({ where: { subscriptionStatus: { in: PAYING } } }),
    prisma.user.count({
      where: { subscriptionStatus: { in: PAYING }, cancelAtPeriodEnd: true },
    }),
    prisma.user.count({ where: { plan: { not: "free" } } }),
    prisma.profile.count({
      where: {
        OR: [
          { experiences: { some: {} } },
          { projects: { some: {} } },
          { educations: { some: {} } },
        ],
      },
    }),
    prisma.githubConnection.count(),
    prisma.user.count({ where: { jobAds: { some: {} } } }),
    prisma.website.count({ where: { published: true } }),
    prisma.jobAd.count(),
    prisma.jobAd.count({ where: { createdAt: { gte: since } } }),
    prisma.jobAd.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.$queryRaw<{ day: string; count: bigint }[]>`
      SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day,
             count(*)::bigint AS count
      FROM users
      WHERE created_at >= ${firstDay}
      GROUP BY 1`,
    prisma.$queryRaw<{ total_score: number }[]>`
      SELECT DISTINCT ON (user_id) total_score
      FROM evaluations
      ORDER BY user_id, created_at DESC`,
  ]);

  const scores = latestScores.map((row) => Number(row.total_score));
  const statusCount = (status: string) =>
    byStatus.find((row) => row.status === status)?._count._all ?? 0;

  return {
    range,
    users,
    newUsers,
    newUsersBefore,
    onboarded,
    activeWeek,
    activeRange,
    paying,
    cancelling,
    mrrCents: paying * PRO_PRICE.amount,
    published,
    applications,
    newApplications,
    signups: fillDays(
      signupRows.map((row) => ({ day: row.day, count: Number(row.count) })),
      range,
      now,
    ),
    funnel: [
      { label: "Signed up", count: users },
      { label: "Finished onboarding", count: onboarded },
      { label: "Built a profile", count: builtProfile },
      { label: "Connected GitHub", count: github },
      { label: "Tracking applications", count: tracking },
      { label: "Published a website", count: published },
      { label: "On a paid plan", count: pro },
    ],
    pipeline: (
      ["saved", "applied", "interview", "offer", "rejected"] as const
    ).map((status) => ({ status, count: statusCount(status) })),
    readiness: {
      scored: scores.length,
      average: scores.length
        ? Math.round(
            scores.reduce((sum, score) => sum + score, 0) / scores.length,
          )
        : null,
      buckets: bucketScores(scores),
    },
  };
}

/* ------------------------------------------------------------ activity --- */

export type ActivityKind =
  "signup" | "github" | "application" | "website" | "document" | "ai-key";

export type ActivityItem = {
  id: string;
  at: Date;
  kind: ActivityKind;
  user: { id: string; name: string; email: string; avatarUrl: string | null };
  text: string;
};

const VENDOR: Record<string, string> = {
  anthropic: "Claude",
  openai: "OpenAI",
  gemini: "Gemini",
};

/** The latest things students did, newest first, across the app. */
export async function recentActivity(
  take = 20,
  kind?: ActivityKind,
): Promise<ActivityItem[]> {
  const prisma = db();
  const wants = (item: ActivityKind) => !kind || kind === item;
  const none = Promise.resolve([] as never[]);
  const person = (user: Named & { id: string; avatarUrl: string | null }) => ({
    id: user.id,
    name: displayName(user),
    email: user.email,
    avatarUrl: user.avatarUrl,
  });

  const [signups, github, jobs, sites, files, keys] = await Promise.all([
    wants("signup")
      ? prisma.user.findMany({
          orderBy: { createdAt: "desc" },
          take,
          select: { ...named, createdAt: true },
        })
      : none,
    wants("github")
      ? prisma.githubConnection.findMany({
          orderBy: { createdAt: "desc" },
          take,
          select: { createdAt: true, username: true, user: { select: named } },
        })
      : none,
    wants("application")
      ? prisma.jobAd.findMany({
          orderBy: { createdAt: "desc" },
          take,
          select: {
            id: true,
            createdAt: true,
            company: true,
            title: true,
            user: { select: named },
          },
        })
      : none,
    wants("website")
      ? prisma.website.findMany({
          where: { publishedAt: { not: null } },
          orderBy: { publishedAt: "desc" },
          take,
          select: { publishedAt: true, slug: true, user: { select: named } },
        })
      : none,
    wants("document")
      ? prisma.uploadedFile.findMany({
          orderBy: { createdAt: "desc" },
          take,
          select: {
            id: true,
            createdAt: true,
            standardName: true,
            user: { select: named },
          },
        })
      : none,
    wants("ai-key")
      ? prisma.aiKey.findMany({
          orderBy: { createdAt: "desc" },
          take,
          select: {
            id: true,
            createdAt: true,
            vendor: true,
            user: { select: named },
          },
        })
      : none,
  ]);

  const items: ActivityItem[] = [
    ...signups.map((user) => ({
      id: `signup-${user.id}`,
      at: user.createdAt,
      kind: "signup" as const,
      user: person(user),
      text: "signed up",
    })),
    ...github.map((row) => ({
      id: `github-${row.user.id}`,
      at: row.createdAt,
      kind: "github" as const,
      user: person(row.user),
      text: `connected GitHub as @${row.username}`,
    })),
    ...jobs.map((row) => ({
      id: `job-${row.id}`,
      at: row.createdAt,
      kind: "application" as const,
      user: person(row.user),
      text: `saved an application: ${[cleanTitle(row.title), row.company].filter(Boolean).join(" at ") || "untitled"}`,
    })),
    ...sites.map((row) => ({
      id: `site-${row.user.id}`,
      at: row.publishedAt as Date,
      kind: "website" as const,
      user: person(row.user),
      text: "published their website",
    })),
    ...files.map((row) => ({
      id: `file-${row.id}`,
      at: row.createdAt,
      kind: "document" as const,
      user: person(row.user),
      text: `uploaded ${row.standardName}`,
    })),
    ...keys.map((row) => ({
      id: `key-${row.id}`,
      at: row.createdAt,
      kind: "ai-key" as const,
      user: person(row.user),
      text: `added their own ${VENDOR[row.vendor] ?? row.vendor} key`,
    })),
  ];
  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, take);
}

/** The admin's own sign-ins, newest first. */
export function adminEvents(take = 50) {
  return db().adminEvent.findMany({
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      kind: true,
      email: true,
      ipHash: true,
      userAgent: true,
      createdAt: true,
    },
  });
}

/* --------------------------------------------------------------- users --- */

export const USER_FILTERS = [
  { id: "all", label: "Everyone" },
  { id: "paid", label: "Paid plan" },
  { id: "free", label: "Free plan" },
  { id: "not-onboarded", label: "Not onboarded" },
  { id: "github", label: "GitHub connected" },
  { id: "published", label: "Website published" },
  { id: "inactive", label: "Inactive 30+ days" },
] as const;
export type UserFilter = (typeof USER_FILTERS)[number]["id"];

export const USER_SORTS = [
  { id: "newest", label: "Newest first" },
  { id: "active", label: "Recently active" },
  { id: "oldest", label: "Oldest first" },
] as const;
export type UserSort = (typeof USER_SORTS)[number]["id"];

export const PER_PAGE = 25;

export type UserQuery = {
  q: string;
  filter: UserFilter;
  sort: UserSort;
  page: number;
};

export function toUserQuery(params: Record<string, unknown>): UserQuery {
  const text = (value: unknown) =>
    typeof value === "string"
      ? value
      : Array.isArray(value)
        ? String(value[0])
        : "";
  const filter = text(params.filter);
  const sort = text(params.sort);
  return {
    q: text(params.q).trim().slice(0, 100),
    filter: USER_FILTERS.some((item) => item.id === filter)
      ? (filter as UserFilter)
      : "all",
    sort: USER_SORTS.some((item) => item.id === sort)
      ? (sort as UserSort)
      : "newest",
    page: Math.max(1, Math.floor(Number(text(params.page)) || 1)),
  };
}

function userWhere(query: UserQuery, now: Date): Prisma.UserWhereInput {
  const and: Prisma.UserWhereInput[] = [];
  if (query.q) {
    and.push({
      OR: [
        { email: { contains: query.q, mode: "insensitive" } },
        { profile: { fullName: { contains: query.q, mode: "insensitive" } } },
        { profile: { targetRole: { contains: query.q, mode: "insensitive" } } },
      ],
    });
  }
  const monthAgo = new Date(now.getTime() - 30 * DAY);
  const filters: Record<UserFilter, Prisma.UserWhereInput | null> = {
    all: null,
    paid: { plan: { not: "free" } },
    free: { plan: "free" },
    "not-onboarded": { onboardingDone: false },
    github: { githubConnection: { isNot: null } },
    published: { website: { is: { published: true } } },
    inactive: {
      OR: [{ lastSeenAt: null }, { lastSeenAt: { lt: monthAgo } }],
    },
  };
  const filter = filters[query.filter];
  if (filter) and.push(filter);
  return and.length ? { AND: and } : {};
}

const ORDER: Record<UserSort, Prisma.UserOrderByWithRelationInput[]> = {
  newest: [{ createdAt: "desc" }],
  oldest: [{ createdAt: "asc" }],
  active: [
    { lastSeenAt: { sort: "desc", nulls: "last" } },
    { createdAt: "desc" },
  ],
};

const userRow = {
  id: true,
  email: true,
  avatarUrl: true,
  plan: true,
  subscriptionStatus: true,
  onboardingDone: true,
  createdAt: true,
  lastSeenAt: true,
  profile: { select: { fullName: true, targetRole: true } },
  githubConnection: { select: { username: true } },
  website: { select: { published: true, slug: true } },
  _count: { select: { jobAds: true, uploadedFiles: true } },
} as const;

async function withScores<T extends { id: string }>(rows: T[]) {
  const latest = await db().evaluation.findMany({
    where: { userId: { in: rows.map((row) => row.id) } },
    orderBy: { createdAt: "desc" },
    distinct: ["userId"],
    select: { userId: true, totalScore: true },
  });
  const score = new Map(latest.map((row) => [row.userId, row.totalScore]));
  return rows.map((row) => ({ ...row, readiness: score.get(row.id) ?? null }));
}

export async function listUsers(query: UserQuery, now = new Date()) {
  const where = userWhere(query, now);
  const [total, rows] = await Promise.all([
    db().user.count({ where }),
    db().user.findMany({
      where,
      orderBy: ORDER[query.sort],
      skip: (query.page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: userRow,
    }),
  ]);
  return { total, rows: await withScores(rows) };
}

/** Every user matching the query, for the CSV export (capped). */
export async function exportUsers(query: UserQuery, now = new Date()) {
  const rows = await db().user.findMany({
    where: userWhere(query, now),
    orderBy: ORDER[query.sort],
    take: 10_000,
    select: userRow,
  });
  return withScores(rows);
}

export type UserRow = Awaited<ReturnType<typeof listUsers>>["rows"][number];

export async function userDetail(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const prisma = db();
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      avatarUrl: true,
      plan: true,
      nonEu: true,
      onboardingDone: true,
      createdAt: true,
      updatedAt: true,
      lastSeenAt: true,
      stripeCustomerId: true,
      subscriptionStatus: true,
      currentPeriodEnd: true,
      cancelAtPeriodEnd: true,
      aiChoice: true,
      profile: {
        select: {
          fullName: true,
          headline: true,
          location: true,
          targetRole: true,
          experienceLevel: true,
          links: true,
          _count: {
            select: {
              experiences: true,
              projects: true,
              educations: true,
              skills: true,
              certifications: true,
              languages: true,
            },
          },
        },
      },
      githubConnection: { select: { username: true, createdAt: true } },
      website: {
        select: {
          template: true,
          slug: true,
          published: true,
          publishedAt: true,
        },
      },
      linkedinStudio: { select: { doneFields: true } },
      aiKeys: { select: { vendor: true, createdAt: true } },
    },
  });
  if (!user) return null;

  const [history, jobs, repos, changes, files] = await Promise.all([
    prisma.evaluation.findMany({
      where: { userId: id },
      orderBy: { createdAt: "desc" },
      take: 60,
      select: { totalScore: true, createdAt: true },
    }),
    prisma.jobAd.findMany({
      where: { userId: id },
      orderBy: { updatedAt: "desc" },
      take: 25,
      select: {
        id: true,
        company: true,
        title: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.githubRepo.aggregate({
      where: { userId: id },
      _count: { _all: true },
      _avg: { healthScore: true },
      _max: { scannedAt: true },
    }),
    prisma.githubChange.groupBy({
      by: ["status"],
      where: { userId: id },
      _count: { _all: true },
    }),
    prisma.uploadedFile.aggregate({
      where: { userId: id },
      _count: { _all: true },
      _sum: { sizeBytes: true },
    }),
  ]);

  return {
    ...user,
    name: displayName(user),
    history: history.reverse(),
    jobs,
    repos: {
      count: repos._count._all,
      averageHealth:
        repos._avg.healthScore === null
          ? null
          : Math.round(repos._avg.healthScore),
      lastScan: repos._max.scannedAt,
    },
    changes: Object.fromEntries(
      changes.map((row) => [row.status, row._count._all]),
    ) as Record<string, number>,
    files: { count: files._count._all, bytes: files._sum.sizeBytes ?? 0 },
  };
}

/* ------------------------------------------------------------- revenue --- */

export async function revenue() {
  const prisma = db();
  const [customers, users] = await Promise.all([
    prisma.user.findMany({
      where: {
        OR: [{ stripeCustomerId: { not: null } }, { plan: { not: "free" } }],
      },
      orderBy: [{ currentPeriodEnd: { sort: "asc", nulls: "last" } }],
      select: {
        ...named,
        plan: true,
        subscriptionStatus: true,
        currentPeriodEnd: true,
        cancelAtPeriodEnd: true,
        stripeCustomerId: true,
        createdAt: true,
      },
    }),
    prisma.user.count(),
  ]);
  const isPaying = (status: string | null) => PAYING.includes(status ?? "");
  const paying = customers.filter((row) => isPaying(row.subscriptionStatus));
  return {
    users,
    customers: customers.map((row) => ({ ...row, name: displayName(row) })),
    paying: paying.length,
    cancelling: paying.filter((row) => row.cancelAtPeriodEnd).length,
    pastDue: customers.filter((row) =>
      ["past_due", "unpaid", "incomplete"].includes(
        row.subscriptionStatus ?? "",
      ),
    ).length,
    ended: customers.filter((row) => row.subscriptionStatus === "canceled")
      .length,
    mrrCents: paying.length * PRO_PRICE.amount,
  };
}

/* -------------------------------------------------------------- system --- */

export type Check = { label: string; ok: boolean; detail: string };

async function timed<T>(work: () => Promise<T>) {
  const started = performance.now();
  const value = await work();
  return { value, ms: Math.round(performance.now() - started) };
}

export async function systemHealth() {
  const prisma = db();
  const env = (name: string) => Boolean(process.env[name]?.trim());

  const database = await timed(
    () =>
      prisma.$queryRaw<{ size: bigint; version: string }[]>`
      SELECT pg_database_size(current_database())::bigint AS size,
             current_setting('server_version') AS version`,
  ).then(
    ({ value, ms }) => ({
      ok: true,
      ms,
      bytes: Number(value[0]?.size ?? 0),
      version: value[0]?.version ?? "",
    }),
    (error: unknown) => ({
      ok: false,
      ms: null,
      bytes: 0,
      version: "",
      error:
        error instanceof Error ? error.message.split("\n")[0] : "Unreachable",
    }),
  );

  const supabase = supabaseEnv();
  const auth = supabase
    ? await timed(() =>
        fetch(`${supabase.url}/auth/v1/settings`, {
          headers: { apikey: supabase.key },
          signal: AbortSignal.timeout(4000),
          cache: "no-store",
        }).then(async (response) => ({
          status: response.status,
          settings: response.ok
            ? ((await response.json()) as {
                external?: Record<string, boolean>;
              })
            : null,
        })),
      ).then(
        ({ value, ms }) => ({
          ok: value.status === 200,
          ms,
          providers: Object.entries(value.settings?.external ?? {})
            .filter(
              ([name, on]) =>
                on && ["email", "github", "google"].includes(name),
            )
            .map(([name]) => name),
        }),
        () => ({ ok: false, ms: null, providers: [] as string[] }),
      )
    : { ok: false, ms: null, providers: [] as string[] };

  const counts = database.ok
    ? await Promise.all([
        prisma.user.count(),
        prisma.profile.count(),
        prisma.jobAd.count(),
        prisma.githubRepo.count(),
        prisma.githubChange.count(),
        prisma.evaluation.count(),
        prisma.uploadedFile.aggregate({
          _count: { _all: true },
          _sum: { sizeBytes: true },
        }),
        prisma.adminEvent.count(),
      ])
    : null;

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim() ?? "";
  const from = process.env.EMAIL_FROM?.trim() ?? "";
  const encryption = Buffer.from(
    process.env.TOKEN_ENCRYPTION_KEY?.trim() ?? "",
    "base64",
  ).length;

  const config: Check[] = [
    {
      label: "Sign-in (Supabase)",
      ok: Boolean(supabase),
      detail: supabase ? "URL and publishable key set" : "Not set",
    },
    {
      label: "File storage",
      ok: env("SUPABASE_SECRET_KEY"),
      detail: env("SUPABASE_SECRET_KEY")
        ? "Secret key set"
        : "SUPABASE_SECRET_KEY missing",
    },
    {
      label: "Encryption key",
      ok: encryption === 32,
      detail:
        encryption === 32
          ? "32 bytes"
          : "TOKEN_ENCRYPTION_KEY missing or wrong length",
    },
    {
      label: "Payments (Stripe)",
      ok: Boolean(stripeKey) && env("STRIPE_WEBHOOK_SECRET"),
      detail: !stripeKey
        ? "Not set"
        : `${stripeKey.startsWith("sk_live_") ? "Live" : "Test"} mode${env("STRIPE_WEBHOOK_SECRET") ? ", webhook secret set" : ", webhook secret missing"}`,
    },
    {
      label: "Email (Resend)",
      ok: env("RESEND_API_KEY") && Boolean(from),
      detail: !env("RESEND_API_KEY")
        ? "Not set"
        : from
          ? `Sending from ${from.replace(/^.*</, "").replace(/>.*$/, "").split("@")[1] ?? from}`
          : "EMAIL_FROM missing",
    },
    {
      label: "Sign-in emails through Launchpad",
      ok: env("SUPABASE_EMAIL_HOOK_SECRET"),
      detail: env("SUPABASE_EMAIL_HOOK_SECRET")
        ? "Send Email hook on"
        : "Off: Supabase sends its own emails",
    },
    {
      label: "AI drafts",
      ok:
        env("GROQ_API_KEY") ||
        (env("CLOUDFLARE_ACCOUNT_ID") && env("CLOUDFLARE_AI_TOKEN")),
      detail:
        [
          env("GROQ_API_KEY") ? "Groq" : "",
          env("CLOUDFLARE_ACCOUNT_ID") && env("CLOUDFLARE_AI_TOKEN")
            ? "Cloudflare"
            : "",
        ]
          .filter(Boolean)
          .join(" and ") || "None: drafts come from templates",
    },
    {
      label: "Analytics (PostHog)",
      ok:
        env("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN") &&
        env("NEXT_PUBLIC_POSTHOG_HOST"),
      detail: env("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN") ? "On" : "Off",
    },
  ];

  return {
    database,
    auth,
    counts: counts
      ? {
          users: counts[0],
          profiles: counts[1],
          applications: counts[2],
          repos: counts[3],
          githubChanges: counts[4],
          evaluations: counts[5],
          files: counts[6]._count._all,
          fileBytes: counts[6]._sum.sizeBytes ?? 0,
          adminEvents: counts[7],
        }
      : null,
    config,
    runtime: {
      node: process.version,
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown",
      region: process.env.VERCEL_REGION ?? "local",
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
      appUrl: process.env.NEXT_PUBLIC_APP_URL ?? null,
    },
  };
}

/* --------------------------------------------------------- experiments --- */

type ArmCounts = {
  users: number;
  finished: number;
  github: number;
  degree: number;
};

/**
 * The onboarding A/B test (lib/core/experiments.ts): each new account in
 * its variant, the share that finished onboarding (the metric) and two
 * guardrails the short flow could hurt (GitHub and degree, the steps it
 * leaves out).
 */
export async function onboardingExperiment() {
  const flag = flagSetting(process.env.EXPERIMENT_ONBOARDING_LENGTH);
  const rows = await db().user.findMany({
    where: { createdAt: { gte: new Date(ONBOARDING_LENGTH.startedAt) } },
    select: {
      id: true,
      createdAt: true,
      onboardingDone: true,
      githubConnection: { select: { userId: true } },
      profile: { select: { _count: { select: { educations: true } } } },
    },
  });

  const arms: Record<OnboardingVariant, ArmCounts> = {
    control: { users: 0, finished: 0, github: 0, degree: 0 },
    short: { users: 0, finished: 0, github: 0, degree: 0 },
  };
  for (const row of rows) {
    const arm = arms[onboardingVariant(row.id, row.createdAt, flag)];
    arm.users += 1;
    if (row.onboardingDone) arm.finished += 1;
    if (row.githubConnection) arm.github += 1;
    if ((row.profile?._count.educations ?? 0) > 0) arm.degree += 1;
  }

  const compare = (field: Exclude<keyof ArmCounts, "users">) =>
    compareArms(
      { users: arms.control.users, converted: arms.control[field] },
      { users: arms.short.users, converted: arms.short[field] },
    );

  return {
    flag,
    arms,
    metric: compare("finished"),
    guardrails: { github: compare("github"), degree: compare("degree") },
  };
}

/* ------------------------------------------------------ service levels --- */

/**
 * Each objective in lib/core/slo.ts against the last SLO_WINDOW_DAYS days.
 * Null when the timings cannot be read (the request_metrics migration not
 * applied yet).
 */
export async function serviceLevels(now = new Date()) {
  const since = new Date(now.getTime() - SLO_WINDOW_DAYS * DAY);
  try {
    const rows = await db().$queryRaw<
      {
        route: string;
        requests: number;
        succeeded: number;
        p50: number | null;
        p95: number | null;
      }[]
    >`
      SELECT route,
             count(*)::int AS requests,
             (count(*) FILTER (WHERE ok))::int AS succeeded,
             percentile_disc(0.5) WITHIN GROUP (ORDER BY duration_ms) AS p50,
             percentile_disc(0.95) WITHIN GROUP (ORDER BY duration_ms) AS p95
      FROM request_metrics
      WHERE created_at >= ${since}
      GROUP BY route`;
    return SLOS.map((slo) => {
      const row = rows.find((item) => item.route === slo.route);
      return {
        slo,
        ...judge(slo, {
          requests: row?.requests ?? 0,
          succeeded: row?.succeeded ?? 0,
          p50: row?.p50 ?? null,
          p95: row?.p95 ?? null,
        }),
      };
    });
  } catch (error) {
    console.warn(
      "Service levels unavailable",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}
