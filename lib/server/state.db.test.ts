import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { sampleState } from "@/lib/testing/fixtures";

/*
 * Round trips through a real Postgres. Run with a disposable database:
 *   TEST_DATABASE_URL=postgres://… npm test
 * (for example `npx prisma dev`, after `prisma migrate deploy`; add
 * `--no-file-parallelism`: it serves one connection at a time). Skipped
 * when TEST_DATABASE_URL is not set, as in CI.
 */

const url = process.env.TEST_DATABASE_URL;
const ada = {
  id: "00000000-0000-4000-8000-0000000000a1",
  email: "ada@example.com",
};
const grace = {
  id: "00000000-0000-4000-8000-0000000000b2",
  email: "grace@example.com",
};

describe.skipIf(!url)("saving and loading a student's data", () => {
  // Loaded after DATABASE_URL points at the test database.
  let state: typeof import("./state");
  let db: typeof import("./db").db;

  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", url ?? "");
    state = await import("./state");
    db = (await import("./db")).db;
    await db().user.deleteMany({ where: { id: { in: [ada.id, grace.id] } } });
  });

  afterAll(async () => {
    await db().user.deleteMany({ where: { id: { in: [ada.id, grace.id] } } });
    await db().$disconnect();
    vi.unstubAllEnvs();
  });

  it("starts a new account empty", async () => {
    const loaded = await state.loadState(ada);
    expect(loaded.onboarded).toBe(false);
    expect(loaded.profile.fullName).toBe("");
    expect(loaded.profile.email).toBe(ada.email);
    expect(loaded.jobAds).toEqual([]);
  });

  it("keeps every part of the profile, in order", async () => {
    const sample = sampleState();
    // Ids made in the browser are UUIDs.
    sample.profile.experiences = sample.profile.experiences.map((item) => ({
      ...item,
      id: crypto.randomUUID(),
    }));
    await state.saveState(ada, {
      onboarded: true,
      profile: sample.profile,
      linkedin: { done: ["headline", "skills"], banner: 1, colour: "#1d4ed8" },
      coverLetter: "Dear team,\n\nA letter.",
      jobAds: sample.jobAds.map((ad) => ({
        ...ad,
        id: crypto.randomUUID(),
        letter: ad.tailored ? "A tailored letter." : undefined,
      })),
      website: {
        template: "developer",
        colour: "#047857",
        subdomain: "ada-test",
        published: true,
      },
      nonEu: true,
      sources: { linkedin: { headline: "Backend developer" }, github: {} },
    });

    const loaded = await state.loadState(ada);
    expect(loaded.onboarded).toBe(true);
    expect(loaded.profile.fullName).toBe(sample.profile.fullName);
    expect(loaded.profile.experiences.map((item) => item.title)).toEqual(
      sample.profile.experiences.map((item) => item.title),
    );
    expect(loaded.profile.experiences[0].bullets).toEqual(
      sample.profile.experiences[0].bullets,
    );
    expect(loaded.profile.skills).toEqual(sample.profile.skills);
    expect(loaded.profile.projects[1].liveUrl).toBe(
      sample.profile.projects[1].liveUrl,
    );
    expect(loaded.linkedin).toEqual({
      done: ["headline", "skills"],
      banner: 1,
      colour: "#1d4ed8",
    });
    expect(loaded.coverLetter).toBe("Dear team,\n\nA letter.");
    expect(loaded.jobAds.map((ad) => ad.title).sort()).toEqual(
      sample.jobAds.map((ad) => ad.title).sort(),
    );
    expect(loaded.jobAds.find((ad) => ad.tailored)?.letter).toBe(
      "A tailored letter.",
    );
    // The tracker: status, details, calendar days and history come back.
    const applied = loaded.jobAds.find((ad) => ad.status === "applied");
    expect(applied).toMatchObject({
      status: "applied",
      appliedOn: "2026-11-12",
      workMode: "hybrid",
      location: "Berlin",
      contact: "Ana Rivera",
      url: "https://jobs.example.com/helio/junior-backend",
    });
    expect(applied?.events.map((item) => item.kind)).toEqual([
      "added",
      "status",
    ]);
    expect(loaded.website).toEqual({
      template: "developer",
      colour: "#047857",
      subdomain: "ada-test",
      published: true,
      // Onboarded: the public address was made, from the name.
      slug: expect.stringMatching(/^ada-lovelace-\d{4}$/),
    });
    expect(loaded.nonEu).toBe(true);
    // Only Stripe sets the plan.
    expect(loaded.plan).toBe("free");
    expect(loaded.billing.hasAccount).toBe(false);
    expect(loaded.sources.linkedin).toEqual({ headline: "Backend developer" });
    // A score was recorded.
    expect(loaded.history.length).toBeGreaterThan(0);
  });

  it("removes what was deleted in the browser", async () => {
    const loaded = await state.loadState(ada);
    await state.saveState(ada, {
      profile: {
        ...loaded.profile,
        experiences: loaded.profile.experiences.slice(1),
      },
      jobAds: loaded.jobAds.slice(1),
    });
    const after = await state.loadState(ada);
    expect(after.profile.experiences).toHaveLength(
      loaded.profile.experiences.length - 1,
    );
    expect(after.jobAds).toHaveLength(loaded.jobAds.length - 1);
  });

  it("refuses a website address someone else has", async () => {
    await expect(
      state.saveState(grace, {
        website: {
          template: "minimal",
          colour: "#c2410c",
          subdomain: "ada-test",
          published: false,
        },
      }),
    ).rejects.toThrow(/already taken/);
  });

  it("never touches another student's rows", async () => {
    const adaAd = (await state.loadState(ada)).jobAds[0];
    // Grace saves an ad that uses Ada's id: it must not overwrite Ada's.
    await state
      .saveState(grace, {
        jobAds: [{ ...adaAd, title: "Overwritten?", company: "Grace Inc" }],
      })
      .catch(() => undefined);
    const stillAda = (await state.loadState(ada)).jobAds.find(
      (ad) => ad.id === adaAd.id,
    );
    expect(stillAda?.title).toBe(adaAd.title);
  });

  it("rejects data in the wrong shape", async () => {
    await expect(
      state.saveState(ada, { profile: { fullName: 42 } }),
    ).rejects.toThrow(/expected shape/);
    await expect(state.saveState(ada, { unknown: true })).rejects.toThrow();
    // The browser cannot make itself Pro.
    await expect(state.saveState(ada, { plan: "pro" })).rejects.toThrow(
      /expected shape/,
    );
  });

  it("deletes every row with the user", async () => {
    await db().user.delete({ where: { id: ada.id } });
    expect(await db().profile.count({ where: { userId: ada.id } })).toBe(0);
    expect(await db().jobAd.count({ where: { userId: ada.id } })).toBe(0);
    expect(await db().document.count({ where: { userId: ada.id } })).toBe(0);
  });
});

describe("GitHub tokens", () => {
  it("encrypts and decrypts, and refuses a tampered value", async () => {
    vi.stubEnv("TOKEN_ENCRYPTION_KEY", Buffer.alloc(32, 7).toString("base64"));
    const { decryptToken, encryptToken } = await import("./github/token");
    const stored = encryptToken("ghp_example_token_value_1234567890");
    expect(stored).not.toContain("ghp_");
    expect(decryptToken(stored)).toBe("ghp_example_token_value_1234567890");
    const tampered =
      stored.slice(0, -4) + (stored.endsWith("A") ? "BBBB" : "AAAA");
    expect(() => decryptToken(tampered)).toThrow();
    vi.unstubAllEnvs();
  });
});
