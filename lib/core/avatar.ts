/*
 * The profile picture from GitHub or Google, when the student signed in
 * with one of them. Supabase copies it into the user's metadata, which the
 * student can also edit, so only pictures hosted by GitHub or Google are
 * used (next.config.ts allows exactly these hosts).
 */

const HOSTS = [
  /^avatars\.githubusercontent\.com$/,
  /^[a-z0-9-]+\.googleusercontent\.com$/,
];

export function safeAvatarUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 1000) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      HOSTS.some((host) => host.test(url.hostname))
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

/** Up to two initials for an avatar: first and last word of the name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";

  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
  return (first + last).toUpperCase();
}

/** GitHub calls it avatar_url; Google sends both avatar_url and picture. */
export function avatarFromMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const data = metadata as Record<string, unknown>;
  return safeAvatarUrl(data.avatar_url) ?? safeAvatarUrl(data.picture);
}
