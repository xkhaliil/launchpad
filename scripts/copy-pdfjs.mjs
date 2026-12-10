// Copies PDF.js's worker into public/pdfjs, so the CV import reads PDFs in
// the browser with the worker from this site, at the installed version.
// Runs after `npm install` (package.json, postinstall); the copy is
// git-ignored.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(
  root,
  "node_modules",
  "pdfjs-dist",
  "build",
  "pdf.worker.min.mjs",
);
const to = join(root, "public", "pdfjs");

if (!existsSync(from)) {
  console.warn("copy-pdfjs: pdfjs-dist is not installed.");
  process.exit(0);
}
mkdirSync(to, { recursive: true });
copyFileSync(from, join(to, "pdf.worker.min.mjs"));
console.log("copy-pdfjs: worker copied to public/pdfjs");
