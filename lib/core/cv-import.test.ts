import { describe, expect, it } from "vitest";
import { tidyText } from "@/lib/cv-text";
import { sampleProfile } from "@/lib/testing/fixtures";
import {
  cvFromText,
  emptyImport,
  groundImport,
  guessRole,
  importCounts,
  mergeImport,
  normalizeDate,
} from "./cv-import";
import type { Profile } from "./types";

const CV = `ADA LOVELACE
Backend Developer
ada.lovelace@example.com | +49 151 2345 6789 | Berlin, Germany
linkedin.com/in/ada-lovelace · github.com/ada-lovelace · https://ada.dev

PROFILE
Computer science graduate who builds APIs in Go and Python.

EXPERIENCE
Backend Intern, Northwind Logistics, Berlin
Sep 2024 – Present
- Built a REST API in Go that serves 40k shipment lookups a day
- Moved the build to GitHub Actions

EDUCATION
BSc Computer Science, TU Berlin
2021 – 2025

SKILLS
Go, Python, PostgreSQL, Docker, Kubernetes, React

LANGUAGES
English (C1), German (B2)`;

let ids = 0;
const newId = () => `id-${++ids}`;

describe("reading a CV without AI", () => {
  it("finds the contact details, links, summary and skills", () => {
    const cv = cvFromText(CV);
    expect(cv.fullName).toBe("Ada Lovelace");
    expect(cv.headline).toBe("Backend Developer");
    expect(cv.email).toBe("ada.lovelace@example.com");
    expect(cv.phone).toBe("+49 151 2345 6789");
    expect(cv.links).toEqual({
      linkedin: "linkedin.com/in/ada-lovelace",
      github: "github.com/ada-lovelace",
      website: "ada.dev",
    });
    expect(cv.summary).toBe(
      "Computer science graduate who builds APIs in Go and Python.",
    );
    expect(cv.skills).toEqual(
      expect.arrayContaining(["Go", "Python", "PostgreSQL", "Docker", "React"]),
    );
  });

  it("does not take a date range for a phone number", () => {
    expect(cvFromText("Jane Doe\n2019 - 2021\nSome text here").phone).toBe("");
  });

  it("tidies the text a file gives", () => {
    expect(tidyText("  A\t\tline  \r\n\r\n\r\n\r\nNext\u0000 ")).toBe(
      "A line\n\nNext",
    );
  });
});

describe("dates", () => {
  it("keeps the month when given, and never makes one up", () => {
    expect(normalizeDate("Sep 2024")).toBe("2024-09");
    expect(normalizeDate("09/2024")).toBe("2024-09");
    expect(normalizeDate("2024-9")).toBe("2024-09");
    expect(normalizeDate("Okt 2023")).toBe("2023-10");
    expect(normalizeDate("2021")).toBe("2021");
    expect(normalizeDate("Present")).toBeNull();
    expect(normalizeDate("heute")).toBeNull();
    expect(normalizeDate("soon")).toBe("");
    expect(normalizeDate("")).toBe("");
  });
});

describe("keeping only what the CV says", () => {
  it("drops what an AI invented", () => {
    const raw = {
      ...emptyImport(),
      fullName: "Ada Lovelace",
      location: "Paris, France",
      experiences: [
        {
          title: "Backend Intern",
          company: "Northwind Logistics",
          location: "Berlin",
          start: "Sep 2024",
          end: "present",
          bullets: [
            "Built a REST API in Go that serves 40k shipment lookups a day",
            "Led a team of 12 engineers at Google",
          ],
        },
        {
          title: "Senior Engineer",
          company: "Google",
          location: "",
          start: "2019",
          end: "2020",
          bullets: [],
        },
      ],
      educations: [
        {
          school: "TU Berlin",
          degree: "BSc",
          field: "Computer Science",
          start: "2021",
          end: "2025",
        },
      ],
      skills: ["Go", "Rust"],
    };
    const cv = groundImport(raw, CV);
    expect(cv.location).toBe("");
    expect(cv.experiences).toHaveLength(1);
    expect(cv.experiences[0]).toMatchObject({
      start: "2024-09",
      end: null,
      bullets: [
        "Built a REST API in Go that serves 40k shipment lookups a day",
      ],
    });
    expect(cv.educations[0]).toMatchObject({ start: "2021", end: "2025" });
    expect(cv.skills).toContain("Go");
    expect(cv.skills).not.toContain("Rust");
    // Contact details come from the text even if the AI missed them.
    expect(cv.email).toBe("ada.lovelace@example.com");
  });
});

describe("merging into a profile", () => {
  const empty: Profile = {
    ...sampleProfile,
    fullName: "",
    headline: "",
    summary: "",
    phone: "",
    location: "",
    links: {},
    experiences: [],
    educations: [],
    projects: [],
    skills: [],
    languages: [],
    certifications: [],
  };
  const cv = groundImport(
    {
      ...cvFromText(CV),
      experiences: [
        {
          title: "Backend Intern",
          company: "Northwind Logistics",
          location: "Berlin",
          start: "2024-09",
          end: null,
          bullets: ["Moved the build to GitHub Actions", "  "],
        },
      ],
      languages: [{ name: "English", level: "C1" }],
    },
    CV,
  );

  it("fills an empty profile", () => {
    const { profile, added } = mergeImport(empty, cv, newId);
    expect(profile.fullName).toBe("Ada Lovelace");
    expect(profile.experiences).toHaveLength(1);
    expect(profile.experiences[0].id).toMatch(/^id-/);
    expect(profile.experiences[0].bullets).toEqual([
      "Moved the build to GitHub Actions",
    ]);
    expect(profile.skills.find((skill) => skill.name === "Go")?.category).toBe(
      "language",
    );
    expect(added).toEqual(
      expect.arrayContaining(["name", "1 experience", "1 language"]),
    );
  });

  it("never replaces what is there, and adds nothing twice", () => {
    const first = mergeImport(empty, cv, newId).profile;
    const kept = { ...first, fullName: "Ada King" };
    const { profile, added } = mergeImport(kept, cv, newId);
    expect(profile.fullName).toBe("Ada King");
    expect(profile.experiences).toHaveLength(1);
    expect(profile.skills).toHaveLength(first.skills.length);
    expect(added).toEqual([]);
  });

  it("counts what it found and guesses the role", () => {
    expect(importCounts(cv).experiences).toBe(1);
    expect(guessRole(cv)).toBe("Backend developer");
  });
});
