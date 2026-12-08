"use server";

import type { FileType } from "@/generated/prisma/client";
import { NotSignedIn, requireUser, type SessionUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { loadState, recordEvaluation } from "@/lib/server/state";
import {
  ALLOWED_TYPES,
  createUploadTarget,
  downloadLink,
  fileExists,
  MAX_FILE_BYTES,
  removeFiles,
  StorageNotConfigured,
} from "@/lib/server/storage";
import { type DocType, docSpecs, standardFileName } from "@/lib/state/catalog";
import type { AppState } from "@/lib/state/types";

/*
 * The documents pack. The browser compresses a file, asks for an upload
 * link, uploads straight to storage, then confirms here; only then is the
 * file recorded.
 */

type Slices = Pick<AppState, "documents" | "history">;
export type DocumentResult<T> =
  | { ok: true; value: T; slices?: Slices }
  | { ok: false; error: string; signedOut?: boolean };
type Result<T> = DocumentResult<T>;

const EXTENSION: Record<string, string> = {
  "application/pdf": "pdf",
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

function specFor(type: string) {
  const spec = docSpecs.find((item) => item.type === type);
  if (!spec) throw new Problem("Unknown document type.");
  return spec;
}

class Problem extends Error {}

async function refreshed(user: SessionUser): Promise<Slices> {
  const history = await recordEvaluation(user);
  const state = await loadState(user);
  return { documents: state.documents, history };
}

async function run<T>(
  work: (user: SessionUser) => Promise<T>,
  refresh: boolean,
): Promise<Result<T>> {
  try {
    const user = await requireUser();
    const value = await work(user);
    return {
      ok: true,
      value,
      ...(refresh ? { slices: await refreshed(user) } : {}),
    };
  } catch (error) {
    if (error instanceof NotSignedIn) {
      return { ok: false, error: "You are signed out.", signedOut: true };
    }
    if (error instanceof Problem || error instanceof StorageNotConfigured) {
      return { ok: false, error: error.message };
    }
    console.error("Document action failed", error);
    return { ok: false, error: "The file could not be stored. Try again." };
  }
}

function checkFile(mimeType: string, size: number) {
  if (!ALLOWED_TYPES.includes(mimeType)) {
    throw new Problem("Only PDF, JPG, PNG and WebP files.");
  }
  if (!(size > 0 && size <= MAX_FILE_BYTES)) {
    throw new Problem("Files can be up to 10 MB after compression.");
  }
}

/** Step 1: a one-time upload link inside the student's own folder. */
export async function prepareUpload(
  type: DocType,
  mimeType: string,
  size: number,
) {
  return run(async (user) => {
    specFor(type);
    checkFile(mimeType, size);
    const path = `${user.id}/${type}/${crypto.randomUUID()}.${EXTENSION[mimeType]}`;
    return createUploadTarget(path);
  }, false);
}

/** Step 2: the upload worked; record it and drop the file it replaces. */
export async function confirmUpload(
  type: DocType,
  path: string,
  meta: { name: string; mimeType: string; size: number; originalSize: number },
) {
  return run(async (user) => {
    const spec = specFor(type);
    checkFile(meta.mimeType, meta.size);
    // Only paths this user was given for this document type.
    if (
      !String(path).startsWith(`${user.id}/${type}/`) ||
      path.includes("..")
    ) {
      throw new Problem("That upload does not belong to you.");
    }
    if (!(await fileExists(path))) {
      throw new Problem("The upload did not arrive. Try again.");
    }
    const profile = await db().profile.findUnique({
      where: { userId: user.id },
    });
    const data = {
      originalName: String(meta.name).slice(0, 255),
      storagePath: path,
      standardName: standardFileName(
        profile?.fullName ?? "",
        spec.label,
        EXTENSION[meta.mimeType],
      ),
      status: "uploaded" as const,
      mimeType: meta.mimeType,
      sizeBytes: Math.round(meta.size),
      originalSizeBytes: Math.round(meta.originalSize),
    };
    const fileType = type as FileType;
    const previous = await db().uploadedFile.findUnique({
      where: { userId_type: { userId: user.id, type: fileType } },
    });
    await db().uploadedFile.upsert({
      where: { userId_type: { userId: user.id, type: fileType } },
      create: { userId: user.id, type: fileType, ...data },
      update: data,
    });
    if (previous && previous.storagePath !== path) {
      await removeFiles([previous.storagePath]).catch(() => undefined);
    }
    return null;
  }, true);
}

export async function removeDocument(type: DocType) {
  return run(async (user) => {
    specFor(type);
    const where = { userId_type: { userId: user.id, type: type as FileType } };
    const file = await db().uploadedFile.findUnique({ where });
    if (!file) return null;
    await removeFiles([file.storagePath]);
    await db().uploadedFile.delete({ where });
    return null;
  }, true);
}

/** A short-lived link to open or download one document. */
export async function documentLink(type: DocType) {
  return run(async (user) => {
    const file = await db().uploadedFile.findUnique({
      where: { userId_type: { userId: user.id, type: type as FileType } },
    });
    if (!file) throw new Problem("That document is not uploaded.");
    return downloadLink(file.storagePath, file.standardName);
  }, false);
}
