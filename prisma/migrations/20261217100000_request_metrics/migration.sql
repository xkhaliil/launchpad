-- Service level objectives (lib/core/slo.ts): one row per timed request,
-- with no user id and no content, read by the admin System page.

-- CreateTable
CREATE TABLE "request_metrics" (
    "id" UUID NOT NULL,
    "route" TEXT NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "ok" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "request_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "request_metrics_route_created_at_idx" ON "request_metrics"("route", "created_at");


-- Row-level security with no policies, as for every table: Supabase's public
-- API can neither read nor write it; only the server, through Prisma, can.
ALTER TABLE "request_metrics" ENABLE ROW LEVEL SECURITY;
