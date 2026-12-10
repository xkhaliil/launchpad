// Makes the admin panel's password hash (lib/server/admin/password.ts reads
// the same format), so the password itself is never stored anywhere.
//
//   npm run admin:hash                 asks for the password (hidden), prints
//                                      ADMIN_PASSWORD_HASH=…
//   npm run admin:hash -- --write      also writes it to .env.local, with a
//                                      session secret if there is none yet
//   npm run admin:hash -- --write --email you@example.com
//
// Without a terminal (piped), the first line of the input is the password.
// Paste the printed values into Vercel → Settings → Environment Variables.

import { randomBytes, scrypt } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const N = 2 ** 15;
const r = 8;
const p = 1;
const KEY_LENGTH = 32;

const args = process.argv.slice(2);
const write = args.includes("--write");
const emailAt = args.indexOf("--email");
const email = emailAt >= 0 ? args[emailAt + 1]?.trim().toLowerCase() : null;

function hidden(question) {
  return new Promise((resolve) => {
    const input = process.stdin;
    process.stdout.write(question);
    input.setRawMode(true);
    input.resume();
    input.setEncoding("utf8");
    let value = "";
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n" || char === "\u0004") {
          input.setRawMode(false);
          input.pause();
          input.off("data", onData);
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u0003") process.exit(130);
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else value += char;
      }
    };
    input.on("data", onData);
  });
}

async function readPassword() {
  if (process.stdin.isTTY) {
    const first = await hidden("Admin password: ");
    const again = await hidden("Once more: ");
    if (first !== again) {
      console.error("The two passwords differ. Nothing was changed.");
      process.exit(1);
    }
    return first;
  }
  let text = "";
  for await (const chunk of process.stdin) text += chunk;
  return text.split(/\r?\n/)[0];
}

const password = await readPassword();
if (!password) {
  console.error("No password given. Nothing was changed.");
  process.exit(1);
}
if (password.length < 12 || /^\d+$/.test(password)) {
  console.warn(
    "Warning: this password is easy to guess. Sign-in attempts are limited, but a long passphrase is much safer.",
  );
}

const salt = randomBytes(16);
const key = await new Promise((resolve, reject) =>
  scrypt(
    password,
    salt,
    KEY_LENGTH,
    { N, r, p, maxmem: 256 * N * r },
    (error, value) => (error ? reject(error) : resolve(value)),
  ),
);
const hash = [
  "scrypt",
  N,
  r,
  p,
  salt.toString("base64url"),
  key.toString("base64url"),
].join(":");

if (!write) {
  console.log(`ADMIN_PASSWORD_HASH=${hash}`);
  process.exit(0);
}

// --write: set the values in .env.local, keeping everything else.
const file = join(dirname(fileURLToPath(import.meta.url)), "..", ".env.local");
const text = existsSync(file) ? readFileSync(file, "utf8") : "";
const eol = text.includes("\r\n") ? "\r\n" : "\n";
const lines = text ? text.split(/\r?\n/) : [];
const set = (name, value, onlyIfMissing = false) => {
  const at = lines.findIndex((line) => line.startsWith(`${name}=`));
  if (at >= 0 && onlyIfMissing && lines[at].slice(name.length + 1).trim())
    return false;
  if (at >= 0) lines[at] = `${name}=${value}`;
  else lines.push(`${name}=${value}`);
  return true;
};
if (!lines.some((line) => line.startsWith("ADMIN_"))) {
  lines.push("", "# Admin panel (/admin): npm run admin:hash -- --write");
}
if (email) set("ADMIN_EMAIL", email);
set("ADMIN_PASSWORD_HASH", hash);
const newSecret = set(
  "ADMIN_SESSION_SECRET",
  randomBytes(32).toString("base64"),
  true,
);
writeFileSync(file, lines.join(eol).replace(/(\r?\n)*$/, eol));
console.log(
  `Saved to .env.local: ${[email ? "ADMIN_EMAIL" : "", "ADMIN_PASSWORD_HASH", newSecret ? "a new ADMIN_SESSION_SECRET" : ""].filter(Boolean).join(", ")}.`,
);
console.log("Restart the dev server, and copy the same values to Vercel.");
