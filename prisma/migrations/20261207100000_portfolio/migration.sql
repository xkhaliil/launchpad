-- Public portfolio pages (/portfolio/<slug>) and the profile picture they show.
-- AlterTable
ALTER TABLE "users" ADD COLUMN     "avatar_url" TEXT;

-- AlterTable
ALTER TABLE "websites" ADD COLUMN     "slug" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "websites_slug_key" ON "websites"("slug");

