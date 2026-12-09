/*
 * Hands a file the browser made (a PDF, a DOCX, an image) to the student as
 * a download.
 */

/** Offers `blob` as a download named `name`. */
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
