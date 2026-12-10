import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashPassword, verifyPassword } from "./password";
import {
  ADMIN_COOKIE,
  adminConfig,
  adminGate,
  readSession,
  signSession,
} from "./session";

const SECRET = Buffer.alloc(32, 7).toString("base64");

describe("admin password", () => {
  it("checks a password against its hash, and nothing else", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(hash).toMatch(/^scrypt:32768:8:1:[\w-]+:[\w-]+$/);
    expect(hash).not.toContain("correct");
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("correct horse batter", hash)).toBe(false);
    // Two hashes of one password differ (a new salt each time).
    expect(await hashPassword("correct horse battery")).not.toBe(hash);
  });

  it("refuses broken hashes and odd costs", async () => {
    const hash = await hashPassword("pass");
    const parts = hash.split(":");
    expect(await verifyPassword("pass", "not a hash")).toBe(false);
    expect(await verifyPassword("pass", "pass")).toBe(false);
    expect(
      await verifyPassword(
        "pass",
        [...parts.slice(0, 1), "1024", ...parts.slice(2)].join(":"),
      ),
    ).toBe(false);
    expect(
      await verifyPassword("pass", [...parts.slice(0, 5), "AAAA"].join(":")),
    ).toBe(false);
  });

  it("reads hashes made by npm run admin:hash", async () => {
    const result = spawnSync(
      process.execPath,
      [join(process.cwd(), "scripts", "admin-hash.mjs")],
      { input: "from the script\n", encoding: "utf8" },
    );
    const hash = result.stdout.trim().replace(/^ADMIN_PASSWORD_HASH=/, "");
    expect(await verifyPassword("from the script", hash)).toBe(true);
  });
});

describe("admin session", () => {
  beforeEach(async () => {
    vi.stubEnv("ADMIN_EMAIL", "Admin@Example.com ");
    vi.stubEnv("ADMIN_PASSWORD_HASH", await hashPassword("pass"));
    vi.stubEnv("ADMIN_SESSION_SECRET", SECRET);
  });
  afterEach(() => vi.unstubAllEnvs());

  it("needs all three settings, and a real hash and secret", () => {
    expect(adminConfig()?.email).toBe("admin@example.com");
    vi.stubEnv("ADMIN_SESSION_SECRET", "short");
    expect(adminConfig()).toBeNull();
    vi.stubEnv("ADMIN_SESSION_SECRET", SECRET);
    vi.stubEnv("ADMIN_PASSWORD_HASH", "a-plain-password");
    expect(adminConfig()).toBeNull();
  });

  it("accepts its own cookie until it expires", () => {
    const config = adminConfig()!;
    const now = Date.now();
    const token = signSession(config, now);
    expect(readSession(token, config, now)?.email).toBe("admin@example.com");
    expect(readSession(token, config, now + 9 * 3_600_000)).toBeNull();
  });

  it("refuses a changed, foreign or outdated cookie", async () => {
    const config = adminConfig()!;
    const token = signSession(config);
    const [payload, mac] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ e: "admin@example.com", v: "x", exp: Date.now() + 1e9 }),
    ).toString("base64url");
    expect(readSession(`${forged}.${mac}`, config)).toBeNull();
    expect(readSession(`${payload}.${mac}x`, config)).toBeNull();
    expect(
      readSession(token, { ...config, secret: Buffer.alloc(32, 9) }),
    ).toBeNull();
    // A new password ends the sessions made before it.
    expect(
      readSession(token, {
        ...config,
        passwordHash: await hashPassword("new"),
      }),
    ).toBeNull();
    expect(readSession(undefined, config)).toBeNull();
  });

  it("lets only a signed-in admin past the proxy", () => {
    const config = adminConfig()!;
    const request = (path: string, cookie?: string) =>
      new NextRequest(`https://launchpad.test${path}`, {
        headers: cookie ? { cookie: `${ADMIN_COOKIE}=${cookie}` } : {},
      });
    const out = adminGate(request("/admin/users?filter=paid"));
    expect(out.status).toBe(307);
    expect(out.headers.get("location")).toBe(
      "https://launchpad.test/admin/login?next=%2Fadmin%2Fusers%3Ffilter%3Dpaid",
    );
    expect(out.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(adminGate(request("/admin/login")).status).toBe(200);

    const token = signSession(config);
    expect(adminGate(request("/admin", token)).status).toBe(200);
    expect(
      adminGate(request("/admin/login", token)).headers.get("location"),
    ).toBe("https://launchpad.test/admin");
    expect(adminGate(request("/admin", "forged.token")).status).toBe(307);
  });
});
