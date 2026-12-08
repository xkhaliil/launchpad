import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/*
 * Portfolio addresses through a real Postgres (see state.db.test.ts):
 *   TEST_DATABASE_URL=postgres://… npm test -- --no-file-parallelism
 */

const url = process.env.TEST_DATABASE_URL;
const twins = [
  { id: "00000000-0000-4000-8000-0000000000d4", email: "ada1@example.com" },
  { id: "00000000-0000-4000-8000-0000000000e5", email: "ada2@example.com" },
];

describe.skipIf(!url)("portfolio addresses", () => {
  let slugs: typeof import("./portfolio-slug");
  let db: typeof import("./db").db;

  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", url ?? "");
    slugs = await import("./portfolio-slug");
    db = (await import("./db")).db;
    const state = await import("./state");
    await db().user.deleteMany({
      where: { id: { in: twins.map((t) => t.id) } },
    });
    for (const user of twins) await state.ensureUser(user);
  });

  afterAll(async () => {
    await db().user.deleteMany({
      where: { id: { in: twins.map((t) => t.id) } },
    });
    await db().$disconnect();
    vi.unstubAllEnvs();
  });

  it("gives two students with the same name different addresses", async () => {
    const [first, second] = await Promise.all(
      twins.map((user) =>
        slugs.ensurePortfolioSlug(user.id, "Ada Lovelace", user.email),
      ),
    );
    expect(first).toMatch(/^ada-lovelace-\d{4}$/);
    expect(second).toMatch(/^ada-lovelace-\d{4}$/);
    expect(first).not.toBe(second);
  });

  it("never changes an address once made", async () => {
    const before = await slugs.ensurePortfolioSlug(
      twins[0].id,
      "Ada Lovelace",
      twins[0].email,
    );
    const after = await slugs.ensurePortfolioSlug(
      twins[0].id,
      "Ada King",
      twins[0].email,
    );
    expect(after).toBe(before);
  });
});
