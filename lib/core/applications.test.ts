import { describe, expect, it } from "vitest";
import { sampleJobAds, sampleProfile } from "@/lib/testing/fixtures";
import type { JobAd } from "@/lib/state/types";
import { applicationEmail, interviewCalendar } from "./application-emails";
import {
  adFacts,
  cleanTitle,
  daysUntil,
  newApplication,
  nextSteps,
  withStatus,
} from "./applications";
import { interviewPrep } from "./interview";

/* Noon on 8 Dec 2026, local time, so day maths does not depend on the zone. */
const NOW = new Date(2026, 11, 8, 12, 0, 0);

const ad = (patch: Partial<JobAd> = {}): JobAd => ({
  ...newApplication(
    {
      id: "j1",
      company: "Helio",
      title: "Junior Backend Engineer",
      text: "Go",
    },
    NOW,
  ),
  ...patch,
});

describe("what an ad says", () => {
  it("reads the way of working, salary, location, deadline and link", () => {
    const facts = adFacts(
      `Junior Backend Engineer
Location: Berlin, Germany
Hybrid: two days in the office.
Salary: €48,000 – €55,000 per year
Apply by 15 December 2026 at https://jobs.example.com/helio/42.`,
      NOW,
    );
    expect(facts).toEqual({
      workMode: "hybrid",
      salary: "€48,000 – €55,000 per year",
      location: "Berlin, Germany",
      deadline: "2026-12-15",
      url: "https://jobs.example.com/helio/42",
    });
  });

  it("knows remote and on site, ISO and dotted dates, and stays quiet otherwise", () => {
    expect(adFacts("A fully remote team.", NOW).workMode).toBe("remote");
    expect(adFacts("You work on-site in Munich.", NOW).workMode).toBe("onsite");
    expect(adFacts("Deadline: 2027-01-31", NOW).deadline).toBe("2027-01-31");
    expect(adFacts("Bewerbungsfrist: 20.12.2026", NOW).deadline).toBe(
      "2026-12-20",
    );
    // A date without a year that has passed means next year.
    expect(adFacts("Applications close March 3", NOW).deadline).toBe(
      "2027-03-03",
    );
    expect(adFacts("Great team, great coffee.", NOW)).toEqual({
      workMode: undefined,
      salary: undefined,
      location: undefined,
      deadline: undefined,
      url: undefined,
    });
  });
});

describe("status", () => {
  it("starts saved, with the ad's facts and a first history line", () => {
    const job = newApplication(
      {
        id: "j2",
        company: "Kite",
        title: "Graduate",
        text: "Remote. Deadline: 2026-12-20",
      },
      NOW,
    );
    expect(job.status).toBe("saved");
    expect(job.workMode).toBe("remote");
    expect(job.deadline).toBe("2026-12-20");
    expect(job.events.map((item) => item.kind)).toEqual(["added"]);
  });

  it("dates the application when it moves to applied, and logs it", () => {
    const applied = withStatus(ad(), "applied", NOW);
    expect(applied.appliedOn).toBe("2026-12-08");
    expect(applied.events.at(-1)?.text).toBe("Moved to Applied");
    // The same status again changes nothing.
    expect(withStatus(applied, "applied", NOW)).toBe(applied);
    // A rejection before applying does not invent an application date.
    expect(withStatus(ad(), "rejected", NOW).appliedOn).toBeNull();
  });

  it("counts days to a date", () => {
    expect(daysUntil("2026-12-10", NOW)).toBe(2);
    expect(daysUntil("2026-12-01", NOW)).toBe(-7);
  });
});

describe("up next", () => {
  it("puts close deadlines, interviews and offers first, and asks for follow-ups", () => {
    const interview = new Date(NOW.getTime() + 2 * 86400000).toISOString();
    const steps = nextSteps(
      [
        ad({ id: "a", deadline: "2026-12-10" }),
        ad({ id: "b", status: "applied", appliedOn: "2026-11-25" }),
        ad({ id: "c", status: "interview", interviewAt: interview }),
        ad({ id: "d", status: "offer" }),
        ad({ id: "e", letter: "" }),
        ad({ id: "f", status: "applied", appliedOn: "2026-12-06" }),
      ],
      NOW,
    );
    expect(steps.map((step) => `${step.jobId}:${step.kind}`)).toEqual([
      "c:interview",
      "a:apply",
      "d:offer",
      "b:follow-up",
      "e:letter",
    ]);
    expect(steps[1].text).toContain("closes in 2 days");
  });

  it("asks for the date of an interview that has none", () => {
    const steps = nextSteps(
      [ad({ status: "interview", interviewAt: null })],
      NOW,
    );
    expect(steps.map((step) => step.kind)).toEqual(["schedule"]);
  });

  it("leaves gender tags out of titles in what it writes", () => {
    expect(cleanTitle("Backend Developer (m/w/d)")).toBe("Backend Developer");
    expect(cleanTitle("Werkstudent (w/m/d) Data")).toBe("Werkstudent Data");
    expect(cleanTitle("Engineer (all genders)")).toBe("Engineer");
    expect(cleanTitle("Engineer (Remote)")).toBe("Engineer (Remote)");
  });

  it("stops asking for a follow-up once one is sent", () => {
    const job = ad({
      status: "applied",
      appliedOn: "2026-11-25",
      events: [
        {
          at: "2026-12-02T10:00:00.000Z",
          kind: "email",
          text: "Sent the follow-up email",
        },
      ],
    });
    expect(nextSteps([job], NOW)).toEqual([]);
  });
});

describe("interview prep", () => {
  it("pairs each requirement with the student's own evidence, or says it is missing", () => {
    const prep = interviewPrep(sampleProfile, sampleJobAds[0]);
    const go = prep.requirements.find((item) => item.skill === "Go");
    expect(go?.evidence[0]).toEqual({
      where: "Northwind Logistics",
      text: "Built a REST API in Go that serves 40k shipment lookups a day",
    });
    const kubernetes = prep.requirements.find(
      (item) => item.skill === "Kubernetes",
    );
    expect(kubernetes?.evidence).toEqual([]);
    expect(
      prep.questions.some((item) => item.text.includes("Kubernetes")),
    ).toBe(true);
    expect(
      prep.questions.some((item) => item.text === "Why Helio Payments?"),
    ).toBe(true);
    expect(prep.askThem.length).toBeGreaterThan(2);
  });
});

describe("emails and calendar", () => {
  it("writes a follow-up from the application, leaving the personal part to fill", () => {
    const email = applicationEmail(
      "follow-up",
      sampleProfile,
      ad({
        contact: "Ana Rivera <ana@helio.example>",
        appliedOn: "2026-11-25",
      }),
    );
    expect(email.subject).toBe(
      "Following up: Junior Backend Engineer application",
    );
    expect(email.body).toMatch(/^Dear Ana Rivera,/);
    expect(email.body).toContain("on 25 November");
    expect(email.body).toContain("[ADD:");
    expect(email.body).toContain("Ada Lovelace");
  });

  it("makes a calendar event for the interview, an hour long, with a reminder", () => {
    const ics = interviewCalendar(
      ad({ interviewAt: "2026-12-15T09:30:00.000Z", location: "Berlin" }),
      NOW,
    );
    expect(ics).toContain("DTSTART:20261215T093000Z");
    expect(ics).toContain("DTEND:20261215T103000Z");
    expect(ics).toContain(
      "SUMMARY:Interview: Junior Backend Engineer at Helio",
    );
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics.split("\r\n")[0]).toBe("BEGIN:VCALENDAR");
  });
});
