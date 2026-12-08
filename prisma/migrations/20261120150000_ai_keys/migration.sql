-- Students' own AI keys (bring your own key), stored encrypted.
-- CreateEnum
CREATE TYPE "AiVendor" AS ENUM ('anthropic', 'openai', 'gemini');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "ai_choice" "AiVendor";

-- CreateTable
CREATE TABLE "ai_keys" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "vendor" "AiVendor" NOT NULL,
    "encrypted_key" TEXT NOT NULL,
    "key_hint" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "models" TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_keys_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ai_keys_user_id_vendor_key" ON "ai_keys"("user_id", "vendor");

-- AddForeignKey
ALTER TABLE "ai_keys" ADD CONSTRAINT "ai_keys_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- No policies: Supabase's public API cannot read or write it; only the server can.
ALTER TABLE "ai_keys" ENABLE ROW LEVEL SECURITY;
