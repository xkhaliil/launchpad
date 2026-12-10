import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/*
 * The admin panel's queries against a real Postgres. Run like
 * lib/server/state.db.test.ts: TEST_DATABASE_URL=postgres://… npm test,
 * with --no-file-parallelism. Skipped without it, as in CI.
 */

const url = process.env.TEST_DATABASE_URL;
const ids = {
  ada: "00000000-0000-4000-8000-00000000ad01",
  bob: "00000000-0000-4000-8000-00000000ad02",
};

describe.skipIf(!url)("admin panel figures", () => {
  let data: typeof import("./data");
  let db: typeof import("../db").db;
  const now = new Date();
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);

  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", url ?? "");
    data = await import("./data");
    db = (await import("../db")).db;
    const prisma = db();
    await prisma.user.deleteMany({ where: { id: { in: Object.values(ids) } } });
    await prisma.user.create({
      data: {
        id: ids.ada,
        email: "ada.admin-test@example.com",
        onboardingDone: true,
        plan: "pro",
        subscriptionStatus: "active",
        stripeCustomerId: "cus_admin_test_ada",
        lastSeenAt: daysAgo(1),
        createdAt: daysAgo(2),
        profile: {
          create: {
            fullName: "Ada Admintest",
            targetRole: "Backend developer",
            experiences: {
              create: {
                id: crypto.randomUUID(),
                company: "Helio",
                title: "Intern",
              },
            },
          },
        },
        jobAds: {
          create: [
            {
              id: crypto.randomUUID(),
              company: "Kite",
              title: "Engineer",
              rawText: "x",
              status: "interview",
            },
            {
              id: crypto.randomUUID(),
              company: "Mesa",
              title: "Dev",
              rawText: "x",
              status: "applied",
            },
          ],
        },
        evaluations: {
          create: [
            {
              totalScore: 40,
              areaScores: {},
              topFixes: [],
              createdAt: daysAgo(2),
            },
            {
              totalScore: 72,
              areaScores: {},
              topFixes: [],
              createdAt: daysAgo(1),
            },
          ],
        },
      },
    });
    await prisma.user.create({
      data: {
        id: ids.bob,
        email: "bob.admin-test@example.com",
        createdAt: daysAgo(40),
        profile: { create: { fullName: "" } },
      },
    });
  });

  afterAll(async () => {
    await db().user.deleteMany({ where: { id: { in: Object.values(ids) } } });
    await db().$disconnect();
    vi.unstubAllEnvs();
  });

  it("counts students, activity, revenue and the funnel", async () => {
    const overview = await data.overview(30, now);
    expect(overview.users).toBeGreaterThanOrEqual(2);
    expect(overview.signups).toHaveLength(30);
    const twoDaysAgo = daysAgo(2).toISOString().slice(0, 10);
    expect(
      overview.signups.find((day) => day.day === twoDaysAgo)?.count,
    ).toBeGreaterThanOrEqual(1);
    expect(overview.paying).toBeGreaterThanOrEqual(1);
    expect(overview.mrrCents).toBe(overview.paying * 500);
    expect(overview.funnel[0].label).toBe("Signed up");
    expect(
      overview.pipeline.find((stage) => stage.status === "interview")?.count,
    ).toBeGreaterThanOrEqual(1);
    expect(overview.readiness.scored).toBeGreaterThanOrEqual(1);
  });

  it("searches, filters and shows the latest score", async () => {
    const found = await data.listUsers(
      data.toUserQuery({ q: "admintest", filter: "paid" }),
      now,
    );
    expect(found.rows.map((row) => row.id)).toEqual([ids.ada]);
    expect(found.rows[0].readiness).toBe(72);
    expect(found.rows[0]._count.jobAds).toBe(2);

    const quiet = await data.listUsers(
      data.toUserQuery({ q: "admin-test", filter: "inactive" }),
      now,
    );
    expect(quiet.rows.map((row) => row.id)).toEqual([ids.bob]);
  });

  it("shows one student in full, and nothing for an unknown id", async () => {
    const ada = await data.userDetail(ids.ada);
    expect(ada?.name).toBe("Ada Admintest");
    expect(ada?.history.map((point) => point.totalScore)).toEqual([40, 72]);
    expect(ada?.profile?._count.experiences).toBe(1);
    expect(await data.userDetail("not-an-id")).toBeNull();
    expect(
      await data.userDetail("00000000-0000-4000-8000-0000000000ff"),
    ).toBeNull();
  });

  it("lists recent activity and customers", async () => {
    const feed = await data.recentActivity(50, "application");
    expect(feed.some((item) => item.user.id === ids.ada)).toBe(true);
    expect(feed.every((item) => item.kind === "application")).toBe(true);
    const money = await data.revenue();
    expect(money.customers.some((row) => row.id === ids.ada)).toBe(true);
  });
});
