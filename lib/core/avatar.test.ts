import { describe, expect, it } from "vitest";
import { avatarFromMetadata, initials, safeAvatarUrl } from "./avatar";

describe("profile pictures from sign-in", () => {
  it("takes GitHub's and Google's pictures", () => {
    expect(
      avatarFromMetadata({
        avatar_url: "https://avatars.githubusercontent.com/u/123?v=4",
      }),
    ).toBe("https://avatars.githubusercontent.com/u/123?v=4");
    expect(
      avatarFromMetadata({
        picture: "https://lh3.googleusercontent.com/a/abc=s96-c",
      }),
    ).toBe("https://lh3.googleusercontent.com/a/abc=s96-c");
  });

  it("ignores anything else the student could put in their metadata", () => {
    for (const value of [
      "http://avatars.githubusercontent.com/u/1",
      "https://evil.example.com/me.png",
      "https://avatars.githubusercontent.com.evil.com/x",
      "javascript:alert(1)",
      "not a url",
      42,
      null,
    ]) {
      expect(safeAvatarUrl(value)).toBeNull();
    }
    expect(avatarFromMetadata(undefined)).toBeNull();
    expect(avatarFromMetadata({ full_name: "Ada" })).toBeNull();
  });

  it("keeps one set of initials rules", () => {
    expect(initials("Ada Lovelace")).toBe("AL");
    expect(initials("  ")).toBe("?");
  });
});
