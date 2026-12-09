// Copies MediaPipe's WebAssembly runtime into public/mediapipe/wasm, so the
// LinkedIn photo tool loads it from this site, at the installed version.
// Runs after `npm install` (package.json, postinstall); the copy is
// git-ignored. Only the classic build is copied: the photo tool uses it.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const to = join(root, "public", "mediapipe", "wasm");

if (!existsSync(from)) {
  console.warn("copy-mediapipe: @mediapipe/tasks-vision is not installed.");
  process.exit(0);
}
mkdirSync(to, { recursive: true });
for (const file of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  copyFileSync(join(from, file), join(to, file));
}
console.log("copy-mediapipe: runtime copied to public/mediapipe/wasm");
