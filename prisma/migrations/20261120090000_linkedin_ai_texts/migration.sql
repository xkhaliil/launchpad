-- LinkedIn texts an AI wrote on request. RLS is already on for linkedin_studio.
-- AlterTable
ALTER TABLE "linkedin_studio" ADD COLUMN     "ai_texts" JSONB;

