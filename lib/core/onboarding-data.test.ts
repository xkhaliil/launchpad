import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fold, type PlaceData, placeIndex, searchPlaces } from "./places";
import {
  FIELDS_OF_STUDY,
  headlineSuggestions,
  matchStart,
  ROLES,
  searchRoles,
  skillCategory,
} from "./roles";

const sample: PlaceData = {
  countries: {
    DE: ["Germany", 83_000_000],
    US: ["United States", 330_000_000],
    TN: ["Tunisia", 11_800_000],
    BR: ["Brazil", 210_000_000],
  },
  places: [
    ["New York City", "New York", "US", 8_800_000],
    ["Berlin", "", "DE", 3_400_000],
    ["São Paulo", "", "BR", 12_000_000],
    ["Tunis", "", "TN", 693_000],
    ["Portland", "Oregon", "US", 650_000],
    ["Portland", "Maine", "US", 66_000],
    ["Bernau bei Berlin", "", "DE", 40_000],
  ],
};
const index = placeIndex(sample);
const labels = (query: string) =>
  searchPlaces(index, query).map((place) => place.label);

describe("place suggestions", () => {
  it("ignores case and accents", () => {
    expect(fold("São Paulo")).toBe("sao paulo");
    expect(fold("Łódź")).toBe("lodz");
    expect(labels("sao")).toEqual(["São Paulo, Brazil"]);
  });

  it("puts names that start with the letters first, the largest first", () => {
    expect(labels("ber")).toEqual([
      "Berlin, Germany",
      "Bernau bei Berlin, Germany",
    ]);
    // An exact name first, then a later word that matches.
    expect(labels("berlin")).toEqual([
      "Berlin, Germany",
      "Bernau bei Berlin, Germany",
    ]);
    expect(labels("york")).toEqual(["New York City, New York, United States"]);
  });

  it("suggests countries and Remote too, and narrows after a comma", () => {
    expect(labels("tun")).toEqual(["Tunisia", "Tunis, Tunisia"]);
    expect(labels("rem")).toEqual(["Remote"]);
    expect(labels("portland")).toEqual([
      "Portland, Oregon, United States",
      "Portland, Maine, United States",
    ]);
    expect(labels("portland, mai")).toEqual(["Portland, Maine, United States"]);
    expect(labels("   ")).toEqual([]);
  });

  it("finds real places in the shipped list", () => {
    const real = placeIndex(
      JSON.parse(
        readFileSync(join(process.cwd(), "lib/server/places.json"), "utf8"),
      ) as PlaceData,
    );
    const first = (query: string) => searchPlaces(real, query, 3)[0]?.label;
    expect(first("sfax")).toBe("Sfax, Tunisia");
    expect(first("paris")).toBe("Paris, France");
    expect(first("berl")).toBe("Berlin, Germany");
  });
});

describe("roles", () => {
  it("has one entry per title, each with skills and a focus", () => {
    const titles = ROLES.map((role) => role.title);
    expect(new Set(titles).size).toBe(titles.length);
    expect(ROLES.length).toBeGreaterThanOrEqual(30);
    for (const role of ROLES) {
      expect(role.skills.length).toBeGreaterThanOrEqual(5);
      expect(role.focus).not.toBe("");
    }
  });

  it("finds a role by the start of any of its names", () => {
    expect(searchRoles("sre")[0].title).toBe("Site reliability engineer");
    expect(searchRoles("pentest")[0].title).toBe("Penetration tester");
    expect(searchRoles("data").map((role) => role.title)).toEqual(
      expect.arrayContaining([
        "Data engineer",
        "Data scientist",
        "Data analyst",
      ]),
    );
  });

  it("files a skill where the CV lists it", () => {
    expect(skillCategory("python")).toBe("language");
    expect(skillCategory("Docker")).toBe("tool");
    expect(skillCategory("AWS")).toBe("cloud");
    expect(skillCategory("React")).toBe("framework");
    expect(skillCategory("Teamwork")).toBe("other");
  });

  it("matches fixed lists by any word", () => {
    expect(matchStart(FIELDS_OF_STUDY, "sci")).toEqual(
      expect.arrayContaining(["Computer Science", "Data Science"]),
    );
  });
});

describe("headline suggestions", () => {
  it("builds headlines only from what the student said", () => {
    expect(
      headlineSuggestions({
        role: "Backend developer",
        level: "graduate",
        location: "Berlin, Germany",
        skills: ["Go", "PostgreSQL"],
      }),
    ).toEqual([
      "Graduate backend developer",
      "Backend developer · Go, PostgreSQL",
      "Backend developer interested in APIs, databases and cloud services",
      "Backend developer · open to roles in Berlin",
      "Aspiring backend developer",
    ]);
  });

  it("keeps names like iOS as they are, and needs a role", () => {
    expect(
      headlineSuggestions({ role: "iOS developer", level: "junior" })[0],
    ).toBe("Junior iOS developer");
    expect(
      headlineSuggestions({ role: "Data analyst", level: "student" })[0],
    ).toBe("Final-year student · aspiring data analyst");
    expect(headlineSuggestions({ role: " ", level: "graduate" })).toEqual([]);
    expect(
      headlineSuggestions({
        role: "Data analyst",
        level: "graduate",
        location: "Remote",
      }),
    ).toContain("Data analyst · open to remote roles");
  });
});
