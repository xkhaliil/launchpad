import { afterEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser, initials } from "./session";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getCurrentUser", () => {
  it("returns nobody when sign-in is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("LAUNCHPAD_DEV_USER_ID", "");
    expect(await getCurrentUser()).toBeNull();
  });

  it("names a signed-in user by their email until they have a profile", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("LAUNCHPAD_DEV_USER_ID", "00000000-0000-4000-8000-000000000001");
    vi.stubEnv("LAUNCHPAD_DEV_USER_EMAIL", "ada@example.com");
    vi.stubEnv("DATABASE_URL", "");
    expect(await getCurrentUser()).toEqual({
      name: "ada",
      email: "ada@example.com",
      avatarUrl: null,
      plan: "free",
    });
  });

  it("never uses the development sign-in in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("LAUNCHPAD_DEV_USER_ID", "00000000-0000-4000-8000-000000000001");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(await getCurrentUser()).toBeNull();
  });
});

describe("initials", () => {
  it.each([
    ["Ada Lovelace", "AL"],
    ["ada", "A"],
    ["  Grace   Brewster Hopper ", "GH"],
    ["élodie durand", "ÉD"],
    ["", "?"],
    ["   ", "?"],
  ])("turns %j into %j", (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});
