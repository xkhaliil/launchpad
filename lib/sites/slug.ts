/*
 * The public portfolio address: /portfolio/<name>-<number>, for example
 * "ada-lovelace-4821". The number keeps two students with the same name
 * apart; the database makes sure no two addresses are the same.
 */

const MAX_BASE = 28;

/** "Zoë O'Brien-Núñez" → "zoe-obrien-nunez". Empty when nothing is left. */
export function slugBase(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_BASE)
    .replace(/-+$/g, "");
}

/** The name if it has letters, else the email's first part, else "student". */
export function portfolioBase(fullName: string, email: string): string {
  return slugBase(fullName) || slugBase(email.split("@")[0] ?? "") || "student";
}

/** A candidate address: the base and a number of `digits` digits. */
export function portfolioSlug(
  base: string,
  random: (min: number, max: number) => number,
  digits = 4,
): string {
  const min = 10 ** (digits - 1);
  return `${base}-${random(min, 10 ** digits)}`;
}

/** What a valid address looks like, before touching the database. */
export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,40}[a-z0-9])?-\d{4,8}$/;
