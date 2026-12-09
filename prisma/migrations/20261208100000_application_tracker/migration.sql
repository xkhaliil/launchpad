-- The application tracker: status, details, dates and history per job ad.
-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('saved', 'applied', 'interview', 'offer', 'rejected');

-- AlterTable
ALTER TABLE "job_ads" ADD COLUMN     "applied_on" DATE,
ADD COLUMN     "contact" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "deadline" DATE,
ADD COLUMN     "events" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "interview_at" TIMESTAMP(3),
ADD COLUMN     "location" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "notes" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "prep_notes" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "salary" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "status" "ApplicationStatus" NOT NULL DEFAULT 'saved',
ADD COLUMN     "work_mode" TEXT;

