"use server";

import { updateTag } from "next/cache";
import { NotSignedIn, requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { portfolioTag } from "@/lib/server/portfolio-slug";
import { removeFiles, storageConfigured } from "@/lib/server/storage";

/**
 * Deletes everything Launchpad stores about the signed-in student (GDPR:
 * right to erasure): their files, then every row, which cascade from the
 * user row. The sign-in account itself stays, so they can start over.
 */
export async function deleteMyData(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  try {
    const user = await requireUser();
    const files = await db().uploadedFile.findMany({
      where: { userId: user.id },
      select: { storagePath: true },
    });
    if (files.length > 0) {
      if (!storageConfigured()) {
        return {
          ok: false,
          error:
            "Your files could not be reached to delete them. Nothing was deleted.",
        };
      }
      await removeFiles(files.map((file) => file.storagePath));
    }
    await db().user.deleteMany({ where: { id: user.id } });
    // Their public portfolio goes with it, at once.
    updateTag(portfolioTag(user.id));
    return { ok: true };
  } catch (error) {
    if (error instanceof NotSignedIn)
      return { ok: false, error: "You are signed out." };
    console.error("Deleting data failed", error);
    return { ok: false, error: "Your data could not be deleted. Try again." };
  }
}
