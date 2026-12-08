import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/*
 * The one Prisma client for the server (plan.md: Prisma for every query).
 * It connects through Supabase's pooler (DATABASE_URL, port 6543); the
 * migrations use the direct connection instead (prisma.config.ts).
 */

/**
 * The client is kept across reloads in development, with the generated
 * class that made it: after `prisma generate` (a new table, a new column)
 * the class changes, and a client made from the old one would reject the
 * new fields ("Unknown field … for include statement").
 */
const cache = globalThis as unknown as {
  launchpadPrisma?: { client: PrismaClient; madeBy: typeof PrismaClient };
};

/**
 * TLS for the database connection. Supabase signs its certificates with its
 * own authority, which Node does not trust by default:
 * - with DATABASE_CA_CERT (the certificate from Supabase → Database →
 *   SSL configuration, newlines written as \n) the server is verified;
 * - without it the connection is still encrypted, but not verified;
 * - local databases (localhost) use no TLS.
 */
function ssl(url: URL) {
  if (["localhost", "127.0.0.1"].includes(url.hostname)) return false;
  const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, "\n").trim();
  return ca ? { ca } : { rejectUnauthorized: false };
}

export function db(): PrismaClient {
  const cached = cache.launchpadPrisma;
  if (cached?.madeBy === PrismaClient) return cached.client;
  // Made by an older generated client: close it and start a new one.
  if (cached) void cached.client.$disconnect().catch(() => {});
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    throw new Error(
      "DATABASE_URL is not set. Add the Supabase pooler URL to .env.local (Supabase → Connect → ORMs → Prisma).",
    );
  }
  const url = new URL(raw);
  // TLS is set below; the URL's sslmode would override it.
  url.searchParams.delete("sslmode");
  const adapter = new PrismaPg({
    connectionString: url.toString(),
    ssl: ssl(url),
  });
  const client = new PrismaClient({ adapter });
  // Reused across requests, and across reloads in development.
  cache.launchpadPrisma = { client, madeBy: PrismaClient };
  return client;
}
