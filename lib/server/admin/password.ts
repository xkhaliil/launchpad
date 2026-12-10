import {
  randomBytes,
  scrypt as scryptCallback,
  type ScryptOptions,
  timingSafeEqual,
} from "node:crypto";

/*
 * The admin password is never stored or written in the code: only its
 * scrypt hash, in ADMIN_PASSWORD_HASH (made by `npm run admin:hash`,
 * scripts/admin-hash.mjs, which uses the same format):
 *
 *   scrypt:<N>:<r>:<p>:<salt, base64url>:<hash, base64url>
 *
 * Colons, not dollar signs: Next expands "$NAME" in .env files.
 */

export const SCRYPT = { N: 2 ** 15, r: 8, p: 1, keyLength: 32 } as const;

function scrypt(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCallback(password, salt, keyLength, options, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
}

const memory = (N: number, r: number) => 256 * N * r;

export async function hashPassword(password: string): Promise<string> {
  const { N, r, p, keyLength } = SCRYPT;
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, keyLength, {
    N,
    r,
    p,
    maxmem: memory(N, r),
  });
  return [
    "scrypt",
    N,
    r,
    p,
    salt.toString("base64url"),
    key.toString("base64url"),
  ].join(":");
}

/** Whether `password` is the one `stored` was made from. */
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.trim().split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [N, r, p] = parts.slice(1, 4).map(Number);
  // Refuse odd costs rather than spend minutes on them.
  if (
    !Number.isInteger(N) ||
    N < 2 ** 14 ||
    N > 2 ** 20 ||
    !Number.isInteger(r) ||
    r < 1 ||
    r > 32 ||
    !Number.isInteger(p) ||
    p < 1 ||
    p > 4
  ) {
    return false;
  }
  const salt = Buffer.from(parts[4], "base64url");
  const expected = Buffer.from(parts[5], "base64url");
  if (salt.length < 8 || expected.length < 16) return false;
  const key = await scrypt(password, salt, expected.length, {
    N,
    r,
    p,
    maxmem: memory(N, r),
  });
  return timingSafeEqual(key, expected);
}
