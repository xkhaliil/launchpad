import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/*
 * Students' own AI keys, through a real Postgres (see state.db.test.ts):
 *   TEST_DATABASE_URL=postgres://… npm test
 * The vendors are not called: fetch answers like their model lists.
 */

const url = process.env.TEST_DATABASE_URL;
const lin = {
  id: "00000000-0000-4000-8000-0000000000c3",
  email: "lin@example.com",
};
const OPENAI_KEY = "sk-proj-student-test-key-1234567890-wxyz";

describe.skipIf(!url)("a student's own AI keys", () => {
  let keys: typeof import("./keys");
  let db: typeof import("../db").db;

  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", url ?? "");
    vi.stubEnv("TOKEN_ENCRYPTION_KEY", Buffer.alloc(32, 7).toString("base64"));
    vi.stubEnv("GROQ_API_KEY", "gsk_launchpad_test");
    keys = await import("./keys");
    db = (await import("../db")).db;
    const state = await import("../state");
    await db().user.deleteMany({ where: { id: lin.id } });
    await state.ensureUser(lin);
  });

  afterAll(async () => {
    await db().user.deleteMany({ where: { id: lin.id } });
    await db().$disconnect();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const modelList = (status: number, ids: string[] = []) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ data: ids.map((id) => ({ id })) }, { status }),
      ),
    );

  it("refuses a key the vendor refuses, and stores nothing", async () => {
    modelList(401);
    await expect(keys.saveKey(lin, "openai", OPENAI_KEY)).rejects.toThrow(
      /refused this key/,
    );
    expect(await db().aiKey.count({ where: { userId: lin.id } })).toBe(0);
  });

  it("stores a working key encrypted, offering only the models it can use", async () => {
    modelList(200, ["gpt-6.2-sol", "gpt-6-luna", "text-embedding-4"]);
    await keys.saveKey(lin, "openai", `  ${OPENAI_KEY}\n`);

    const row = await db().aiKey.findUniqueOrThrow({
      where: { userId_vendor: { userId: lin.id, vendor: "openai" } },
    });
    expect(row.encryptedKey).not.toContain(OPENAI_KEY);
    expect(row.encryptedKey.startsWith("v1:")).toBe(true);
    expect(row.keyHint).toBe("wxyz");
    expect(row.models).toEqual(["gpt-6.2-sol", "gpt-6-luna"]);
    expect(row.model).toBe("gpt-6.2-sol");

    const settings = await keys.aiSettings(lin.id);
    expect(settings.choice).toBe("openai");
    expect(JSON.stringify(settings)).not.toContain(OPENAI_KEY);
  });

  it("writes with that key only, never handing over to another provider", async () => {
    const providers = await keys.providersFor(lin.id);
    expect(providers.map((provider) => provider.name)).toEqual(["OpenAI"]);
    expect(providers[0].model("large")).toBe("gpt-6.2-sol");
  });

  it("switches models and back to Launchpad's AI", async () => {
    await keys.setModel(lin, "openai", "gpt-6-luna");
    expect((await keys.providersFor(lin.id))[0].model("large")).toBe(
      "gpt-6-luna",
    );
    await expect(keys.setModel(lin, "openai", "gpt-6.2-astra")).rejects.toThrow(
      /not available/,
    );

    await keys.setChoice(lin, null);
    expect(
      (await keys.providersFor(lin.id)).map((provider) => provider.name),
    ).toEqual(["Groq"]);
    await expect(keys.setChoice(lin, "anthropic")).rejects.toThrow(
      /Add your Claude key/,
    );
  });

  it("goes back to Launchpad's AI when the key in use is removed", async () => {
    await keys.setChoice(lin, "openai");
    await keys.removeKey(lin, "openai");
    const settings = await keys.aiSettings(lin.id);
    expect(settings.keys).toEqual([]);
    expect(settings.choice).toBeNull();
  });
});
