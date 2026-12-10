/*
 * A CV file's text, read in the browser: the file itself is never uploaded
 * (lib/core/cv-import.ts explains the import). PDF through PDF.js (its
 * worker is served from /pdfjs, scripts/copy-pdfjs.mjs), Word (.docx) by
 * unzipping it, plain text as it is.
 */

export class CvFileProblem extends Error {}

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PAGES = 10;
const DOCX =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const WORD = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

/** Lines trimmed, spaces collapsed, at most one blank line in a row. */
export function tidyText(text: string): string {
  return text
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t ]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 40_000);
}

export async function cvText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (file.size > MAX_BYTES) {
    throw new CvFileProblem(
      "That file is over 10 MB. A CV is usually much smaller: try exporting it again.",
    );
  }
  let text: string;
  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    text = await pdfText(file);
  } else if (name.endsWith(".docx") || file.type === DOCX) {
    text = await docxText(file);
  } else if (name.endsWith(".txt") || file.type === "text/plain") {
    text = await file.text();
  } else if (name.endsWith(".doc")) {
    throw new CvFileProblem(
      "Old Word files (.doc) cannot be read here. Save it as .docx or PDF, then try again.",
    );
  } else {
    throw new CvFileProblem("Choose a PDF or Word (.docx) file.");
  }
  const clean = tidyText(text);
  if (clean.replace(/\s/g, "").length < 60) {
    throw new CvFileProblem(
      "No text was found in this file. If it is a scan or a photo, export your CV again as a PDF with text, or use the Word file.",
    );
  }
  return clean;
}

async function pdfText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
  });
  let document;
  try {
    document = await task.promise;
  } catch {
    throw new CvFileProblem(
      "This PDF could not be opened. If it has a password, remove it and try again.",
    );
  }
  const pages: string[] = [];
  try {
    for (
      let number = 1;
      number <= Math.min(document.numPages, MAX_PAGES);
      number++
    ) {
      const page = await document.getPage(number);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let line = "";
      let lastY: number | null = null;
      let lastEnd = 0;
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const x = item.transform[4];
        const y = item.transform[5];
        // A new line when the text moves down; a space when it jumps right.
        if (lastY !== null && Math.abs(y - lastY) > 2) {
          lines.push(line);
          line = "";
        } else if (
          line &&
          x - lastEnd > 1.5 &&
          !line.endsWith(" ") &&
          !item.str.startsWith(" ")
        ) {
          line += " ";
        }
        line += item.str;
        lastY = y;
        lastEnd = x + item.width;
        if (item.hasEOL) {
          lines.push(line);
          line = "";
          lastY = null;
        }
      }
      if (line) lines.push(line);
      pages.push(lines.join("\n"));
      page.cleanup();
    }
  } finally {
    await task.destroy();
  }
  return pages.join("\n\n");
}

/** The paragraphs of the document, after those of its page headers. */
async function docxText(file: File): Promise<string> {
  const { strFromU8, unzipSync } = await import("fflate");
  let parts: Record<string, Uint8Array>;
  try {
    parts = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (entry) =>
        /^word\/(document|header\d*)\.xml$/.test(entry.name) &&
        entry.originalSize < 20 * 1024 * 1024,
    });
  } catch {
    throw new CvFileProblem("This Word file could not be opened.");
  }
  const names = Object.keys(parts).sort((a, b) =>
    a.includes("header") === b.includes("header")
      ? a.localeCompare(b)
      : a.includes("header")
        ? -1
        : 1,
  );
  if (!names.includes("word/document.xml")) {
    throw new CvFileProblem("This Word file could not be opened.");
  }
  const out: string[] = [];
  for (const name of names) {
    const xml = new DOMParser().parseFromString(
      strFromU8(parts[name]),
      "application/xml",
    );
    for (const paragraph of Array.from(xml.getElementsByTagNameNS(WORD, "p"))) {
      let line = "";
      const walk = (node: Element) => {
        for (const child of Array.from(node.children)) {
          if (child.namespaceURI === WORD && child.localName === "p") continue;
          if (child.namespaceURI === WORD && child.localName === "t") {
            line += child.textContent ?? "";
          } else if (child.namespaceURI === WORD && child.localName === "tab") {
            line += " ";
          } else if (
            child.namespaceURI === WORD &&
            (child.localName === "br" || child.localName === "cr")
          ) {
            line += "\n";
          } else {
            walk(child);
          }
        }
      };
      walk(paragraph);
      out.push(line);
    }
  }
  return out.join("\n");
}
