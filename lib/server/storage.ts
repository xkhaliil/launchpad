import { createClient } from "@supabase/supabase-js";
import { DOCUMENTS_BUCKET } from "@/lib/state/catalog";
import { supabaseEnv } from "@/lib/supabase/env";

/*
 * Uploaded documents live in a private Supabase Storage bucket (S3-compatible
 * object storage, in the same project). Only the server can hand out upload
 * and download links, and only for the signed-in student's own folder, so
 * the bucket needs no public access and no storage policies.
 *
 * To move to AWS S3 later, reimplement the four exported functions.
 */

const BUCKET = DOCUMENTS_BUCKET;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_TYPES = [
  "application/pdf",
  "image/webp",
  "image/jpeg",
  "image/png",
];

export class StorageNotConfigured extends Error {
  constructor() {
    super(
      "File storage is not set up: add SUPABASE_SECRET_KEY (Supabase → Project settings → API keys) to .env.local.",
    );
  }
}

function admin() {
  const env = supabaseEnv();
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!env || !secret) throw new StorageNotConfigured();
  return createClient(env.url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function storageConfigured() {
  return Boolean(supabaseEnv() && process.env.SUPABASE_SECRET_KEY?.trim());
}

let bucketReady = false;

/** Creates the private bucket the first time it is needed. */
async function bucket() {
  const client = admin();
  if (!bucketReady) {
    const { data } = await client.storage.getBucket(BUCKET);
    if (!data) {
      const { error } = await client.storage.createBucket(BUCKET, {
        public: false,
        fileSizeLimit: MAX_FILE_BYTES,
        allowedMimeTypes: ALLOWED_TYPES,
      });
      if (error && !/already exists/i.test(error.message)) throw error;
    }
    bucketReady = true;
  }
  return client.storage.from(BUCKET);
}

/** A one-time link the browser uploads one file to. */
export async function createUploadTarget(path: string) {
  const { data, error } = await (await bucket()).createSignedUploadUrl(path);
  if (error) throw error;
  return { path: data.path, token: data.token };
}

export async function fileExists(path: string): Promise<boolean> {
  const { data } = await (await bucket()).exists(path);
  return Boolean(data);
}

export async function removeFiles(paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await (await bucket()).remove(paths);
  if (error) throw error;
}

/** A link valid for a minute, downloading under the standard file name. */
export async function downloadLink(path: string, fileName: string) {
  const { data, error } = await (
    await bucket()
  ).createSignedUrl(path, 60, {
    download: fileName,
  });
  if (error) throw error;
  return data.signedUrl;
}
