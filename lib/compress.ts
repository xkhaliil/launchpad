"use client";

import { PDFDocument } from "pdf-lib";

/*
 * Makes an upload as small as it can be while staying readable, before it
 * leaves the browser:
 * - images are scaled to 1800 px on the long side (a scanned page stays
 *   sharp) and saved as WebP;
 * - PDFs are rewritten compactly (object streams, unused parts dropped),
 *   which loses nothing: text stays text and selectable.
 * The original is kept whenever it is already the smaller one.
 */

export type Compressed = {
  blob: Blob;
  mimeType: string;
  size: number;
  originalSize: number;
};

const MAX_SIDE = 1800;
const QUALITY = 0.72;

export const ACCEPTED = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

function keep(file: File): Compressed {
  return {
    blob: file,
    mimeType: file.type,
    size: file.size,
    originalSize: file.size,
  };
}

function smaller(file: File, blob: Blob | null, mimeType: string): Compressed {
  if (!blob || blob.size >= file.size) return keep(file);
  return { blob, mimeType, size: blob.size, originalSize: file.size };
}

async function compressImage(file: File): Promise<Compressed> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return keep(file);
  // White under transparent areas, as on paper.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, QUALITY),
    );
  const webp = await encode("image/webp");
  // Browsers that cannot write WebP fall back to PNG; use JPEG then.
  if (webp?.type === "image/webp") return smaller(file, webp, "image/webp");
  return smaller(file, await encode("image/jpeg"), "image/jpeg");
}

async function compressPdf(file: File): Promise<Compressed> {
  try {
    const document = await PDFDocument.load(await file.arrayBuffer(), {
      updateMetadata: false,
    });
    const bytes = await document.save({ useObjectStreams: true });
    return smaller(
      file,
      new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
      "application/pdf",
    );
  } catch {
    // Encrypted or unusual PDFs are uploaded as they are.
    return keep(file);
  }
}

export async function compressForUpload(file: File): Promise<Compressed> {
  if (file.type === "application/pdf") return compressPdf(file);
  if (ACCEPTED.includes(file.type)) return compressImage(file);
  throw new Error("Only PDF, JPG, PNG and WebP files.");
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
