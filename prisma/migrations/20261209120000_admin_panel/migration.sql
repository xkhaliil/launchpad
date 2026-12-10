-- The admin panel (app/admin): when each account last used the app, and the
-- admin's sign-in log, which also slows down password guessing.

-- CreateEnum
CREATE TYPE "AdminEventKind" AS ENUM ('login_ok', 'login_failed', 'login_locked', 'logout');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "last_seen_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "admin_events" (
    "id" UUID NOT NULL,
    "kind" "AdminEventKind" NOT NULL,
    "email" TEXT NOT NULL DEFAULT '',
    "ip_hash" TEXT NOT NULL DEFAULT '',
    "user_agent" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_events_kind_created_at_idx" ON "admin_events"("kind", "created_at");

-- CreateIndex
CREATE INDEX "admin_events_ip_hash_created_at_idx" ON "admin_events"("ip_hash", "created_at");


-- Row-level security with no policies, as for every table: Supabase's public
-- API can neither read nor write it; only the server, through Prisma, can.
ALTER TABLE "admin_events" ENABLE ROW LEVEL SECURITY;
