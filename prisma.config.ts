import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Prisma's CLI does not read Next's env files on its own.
config({ path: ".env.local", quiet: true });
config({ quiet: true });

/*
 * Migrations use the direct connection (DIRECT_URL, port 5432): Supabase's
 * pooler (DATABASE_URL, port 6543) cannot run them. The app itself connects
 * through the pooler, in lib/server/db.ts.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
});
