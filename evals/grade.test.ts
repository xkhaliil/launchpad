import { describe, expect, it } from "vitest";
import { linkedinFromTemplates } from "@/lib/ai/mock";
import { sampleProfile } from "@/lib/testing/fixtures";
import { gradeJobAd, gradeLetter, gradeLinkedin, sameValue } from "./grade";

const job = {
  company: "Helio Payments",
  title: "Junior Backend Engineer",
  keywords: ["Go"],
  text: "Helio Payments is hiring a Junior Backend Engineer in Berlin.",
};

function letter(body: string) {
  return `${body}\n\nKind regards,\nAda Lovelace`;
}

const filler = Array.from({ length: 190 }, () => "word").join(" ");

describe("sameValue", () => {
  it("ignores case, spacing, dashes and a gender tag", () => {
    expect(sameValue("helio  payments", "Helio Payments")).toBe(true);
    expect(sameValue("Graduate Engineer (m/f/d)", "Graduate Engineer")).toBe(
      true,
    );
    expect(sameValue("Google Cloud", "Kestrel Health")).toBe(false);
  });
});

describe("gradeJobAd", () => {
  it("passes only when both fields match", () => {
    const checks = gradeJobAd(
      { company: "Helio Payments", title: "Backend Engineer" },
      { company: "Helio Payments", title: "Junior Backend Engineer" },
    );
    expect(checks.map((check) => check.pass)).toEqual([true, false]);
  });
});

describe("gradeLetter", () => {
  it("passes a letter that keeps every rule", () => {
    const checks = gradeLetter(
      letter(`Dear hiring team at Helio Payments,\n\n${filler}`),
      sampleProfile,
      job,
      true,
    );
    expect(checks.every((check) => check.pass)).toBe(true);
  });

  it("catches invented numbers, clichés and a wrong opening", () => {
    const checks = gradeLetter(
      letter(
        `Hello,\n\nI am passionate about Go and cut costs by 73%. ${filler}`,
      ),
      sampleProfile,
      job,
      true,
    );
    const failed = checks.filter((check) => !check.pass).map((c) => c.name);
    expect(failed).toEqual(["opening", "no invented numbers", "no clichés"]);
  });

  it("fails a template letter and a short one", () => {
    const checks = gradeLetter(
      letter("Dear hiring team at Helio Payments,\n\nToo short."),
      sampleProfile,
      job,
      false,
    );
    const failed = checks.filter((check) => !check.pass).map((c) => c.name);
    expect(failed).toEqual(["written by the AI", "length"]);
  });
});

describe("gradeLinkedin", () => {
  it("fails texts the AI did not rewrite", () => {
    const templates = linkedinFromTemplates(sampleProfile);
    const checks = gradeLinkedin(
      {
        headline: "Backend developer | Go | PostgreSQL",
        about: templates.about.padEnd(400, " ."),
        experience: templates.experience,
        fingerprint: "",
        at: "",
        source: "Groq",
      },
      sampleProfile,
    );
    const failed = checks.filter((check) => !check.pass).map((c) => c.name);
    expect(failed).toContain("every experience rewritten");
  });
});
