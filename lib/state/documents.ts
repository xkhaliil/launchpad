"use client";

import * as actions from "@/app/actions/documents";
import type { DocumentResult } from "@/app/actions/documents";
import { compressForUpload, formatBytes } from "@/lib/compress";
import { createClient } from "@/lib/supabase/client";
import { type DocType, DOCUMENTS_BUCKET } from "./catalog";
import { toLogin } from "./navigate";
import { notify } from "./notices";
import { applyServerState } from "./store";

/*
 * Uploading a document: compress in the browser, get a one-time upload link
 * from the server, upload straight to storage, then confirm on the server.
 */

/** Shows a failure as a notice; takes in refreshed data on success. */
function succeeded<T>(
  result: DocumentResult<T>,
): result is Extract<DocumentResult<T>, { ok: true }> {
  if (!result.ok) {
    notify(result.error);
    if (result.signedOut) toLogin();
    return false;
  }
  if (result.slices) applyServerState(result.slices);
  return true;
}

export async function uploadDocument(
  type: DocType,
  file: File,
  onStep: (step: string) => void,
): Promise<boolean> {
  try {
    onStep("Compressing…");
    const compressed = await compressForUpload(file);

    onStep("Uploading…");
    const target = await actions.prepareUpload(
      type,
      compressed.mimeType,
      compressed.size,
    );
    if (!succeeded(target)) return false;
    const { error } = await createClient()
      .storage.from(DOCUMENTS_BUCKET)
      .uploadToSignedUrl(
        target.value.path,
        target.value.token,
        compressed.blob,
        {
          contentType: compressed.mimeType,
        },
      );
    if (error) {
      notify("The upload did not go through. Try again.");
      return false;
    }

    const confirmed = await actions.confirmUpload(type, target.value.path, {
      name: file.name,
      mimeType: compressed.mimeType,
      size: compressed.size,
      originalSize: compressed.originalSize,
    });
    if (!succeeded(confirmed)) return false;
    notify(
      compressed.size < compressed.originalSize
        ? `Uploaded, ${formatBytes(compressed.originalSize)} → ${formatBytes(compressed.size)}.`
        : "Uploaded. It was already as small as it gets.",
      "success",
    );
    return true;
  } catch (error) {
    notify(
      error instanceof Error && /Only PDF/.test(error.message)
        ? error.message
        : "The file could not be uploaded. Try again.",
    );
    return false;
  }
}

export async function removeDocument(type: DocType) {
  return succeeded(await actions.removeDocument(type));
}

/** Opens a document in a new tab through a link valid for a minute. */
export async function openDocument(type: DocType) {
  // Opened before the request, so the browser does not block it.
  const tab = window.open("about:blank", "_blank");
  if (tab) tab.opener = null;
  const result = await actions.documentLink(type);
  if (succeeded(result) && tab) tab.location.href = result.value;
  else tab?.close();
}
