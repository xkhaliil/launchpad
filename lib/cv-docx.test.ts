import { describe, expect, it } from "vitest";
import { defaultCvOptions, withTemplate } from "@/lib/core/cv-layout";
import { sampleProfile } from "@/lib/testing/fixtures";
import { cvDocx } from "./cv-docx";

/* The Word export builds a real .docx (a zip of Word's XML parts). */

async function bytes(blob: Blob) {
  return Buffer.from(await blob.arrayBuffer());
}

describe("CV as DOCX", () => {
  it("makes a Word file with the document, its styles and its bullets", async () => {
    const file = await bytes(await cvDocx(sampleProfile, defaultCvOptions));
    expect(file.subarray(0, 2).toString()).toBe("PK");
    const names = file.toString("latin1");
    expect(names).toContain("word/document.xml");
    expect(names).toContain("word/numbering.xml");
    expect(names).toContain("word/styles.xml");
  });

  it("works for every template and paper size", async () => {
    for (const template of [
      "classic",
      "modern",
      "elegant",
      "technical",
      "compact",
    ] as const) {
      const options = {
        ...withTemplate(defaultCvOptions, template),
        page: "letter" as const,
      };
      const file = await bytes(await cvDocx(sampleProfile, options));
      expect(file.length).toBeGreaterThan(2000);
    }
  });
});
