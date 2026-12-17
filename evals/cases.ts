import type { Profile } from "@/lib/core/types";
import type { LetterJob } from "@/lib/server/ai/writer";
import { sampleJobAds, sampleProfile } from "@/lib/testing/fixtures";

/*
 * The eval set: 15 cases for the three writing tasks students use most,
 * graded by the checks in grade.ts. Every person and company is made up.
 */

export type EvalCase =
  | {
      id: string;
      task: "job-ad";
      /** What the case tests. */
      about: string;
      text: string;
      expect: { company: string; title: string };
    }
  | {
      id: string;
      task: "letter";
      about: string;
      profile: Profile;
      job?: LetterJob;
    }
  | { id: string; task: "linkedin"; about: string; profile: Profile };

/* -------------------------------------------------------------- people --- */

const ada = sampleProfile;

const bo: Profile = {
  fullName: "Bo Chen",
  headline: "Frontend developer",
  summary: "Graduate who builds accessible web apps with React and TypeScript.",
  location: "Amsterdam, Netherlands",
  email: "bo.chen@example.com",
  phone: "",
  links: { github: "github.com/bo-chen" },
  targetRole: "Frontend developer",
  experienceLevel: "graduate",
  experiences: [
    {
      id: "exp-tulip",
      company: "Tulip Studio",
      title: "Frontend Intern",
      location: "Amsterdam",
      start: "2025-02",
      end: "2025-08",
      bullets: [
        "Rebuilt the booking form in React, raising completed bookings by 18%",
        "Fixed 42 accessibility issues found in an audit",
      ],
    },
  ],
  projects: [
    {
      id: "proj-palette",
      name: "palette-kit",
      description: "Colour palette generator with contrast checks.",
      tech: ["TypeScript", "React", "Vite"],
      repoUrl: "github.com/bo-chen/palette-kit",
      bullets: ["Starred by 310 developers on GitHub"],
    },
  ],
  educations: [
    {
      id: "edu-uva",
      school: "University of Amsterdam",
      degree: "BSc",
      field: "Computer Science",
      start: "2021-09",
      end: "2025-07",
    },
  ],
  skills: [
    { name: "TypeScript", category: "language" },
    { name: "React", category: "framework" },
    { name: "CSS", category: "language" },
    { name: "Accessibility", category: "other" },
    { name: "Git", category: "tool" },
  ],
  languages: [{ name: "English", level: "C2" }],
  certifications: [],
};

/** Few facts on purpose: the writer must use placeholders, not invent. */
const sara: Profile = {
  fullName: "Sara Okafor",
  headline: "Data analyst",
  summary: "",
  location: "Dublin, Ireland",
  email: "sara.okafor@example.com",
  phone: "",
  links: {},
  targetRole: "Data analyst",
  experienceLevel: "student",
  experiences: [],
  projects: [
    {
      id: "proj-rent",
      name: "dublin-rents",
      description: "Analysis of rent prices in Dublin from public data.",
      tech: ["Python", "pandas", "SQL"],
      bullets: ["Cleaned and joined three public datasets"],
    },
  ],
  educations: [
    {
      id: "edu-tcd",
      school: "Trinity College Dublin",
      degree: "BA",
      field: "Computer Science",
      start: "2023-09",
      end: "2027-06",
    },
  ],
  skills: [
    { name: "Python", category: "language" },
    { name: "SQL", category: "language" },
    { name: "pandas", category: "framework" },
  ],
  languages: [{ name: "English", level: "C2" }],
  certifications: [],
};

const luca: Profile = {
  fullName: "Luca Rossi",
  headline: "Junior full-stack developer",
  summary:
    "Former logistics planner who retrained as a developer through a 16-week bootcamp.",
  location: "Milan, Italy",
  email: "luca.rossi@example.com",
  phone: "",
  links: { github: "github.com/luca-rossi" },
  targetRole: "Full-stack developer",
  experienceLevel: "junior",
  experiences: [
    {
      id: "exp-sole",
      company: "Sole Freight",
      title: "Logistics Planner",
      location: "Milan",
      start: "2019-01",
      end: "2024-12",
      bullets: [
        "Planned routes for 25 delivery vans every day",
        "Built Excel tools that the planning team still uses",
      ],
    },
    {
      id: "exp-bootcamp",
      company: "Codeworks Bootcamp",
      title: "Full-stack trainee",
      location: "Milan",
      start: "2025-01",
      end: "2025-05",
      bullets: ["Built 4 apps with Node.js, Express and PostgreSQL in a team"],
    },
  ],
  projects: [
    {
      id: "proj-fleet",
      name: "fleet-board",
      description: "Dashboard for small delivery fleets.",
      tech: ["Node.js", "Express", "PostgreSQL", "React"],
      repoUrl: "github.com/luca-rossi/fleet-board",
      bullets: ["Shows each van's next stop on a live map"],
    },
  ],
  educations: [],
  skills: [
    { name: "JavaScript", category: "language" },
    { name: "Node.js", category: "framework" },
    { name: "PostgreSQL", category: "tool" },
    { name: "React", category: "framework" },
  ],
  languages: [
    { name: "Italian", level: "Native" },
    { name: "English", level: "B2" },
  ],
  certifications: [],
};

/* ------------------------------------------------------------ job ads --- */

const helio = sampleJobAds[0];

const ADS = {
  kestrel: `About us
Kestrel Health builds software that helps clinics in Ireland book patients faster. We are 40 people and growing.

Position: Frontend Developer (React)
You will build our booking app with React and TypeScript, work with designers, and care about accessibility.
We use Google Cloud and Figma. Salary: €45,000–€55,000. Hybrid in Dublin.`,
  northwind: `Graduate Software Engineer – Northwind Robotics

Northwind Robotics designs warehouse robots used across Europe. As a Graduate Software Engineer you will write Python and C++ for our fleet software, join code reviews, and learn from senior engineers. Start: September 2027. Location: Munich.`,
  recruiter: `Our client, a fast-growing fintech in Amsterdam, is hiring a Data Analyst to join its risk team.
You will write SQL every day, build dashboards in Looker and explain trends to product managers. Python is a plus.
Apply through Brightpath Recruitment.`,
  cloudy: `Cloudberry is looking for a Junior DevOps Engineer.
Our platform runs on Kubernetes and Terraform, and we deploy 30 times a day. You will improve our CI/CD pipelines and on-call runbooks.
Partners include AWS and Datadog. Remote within the EU.`,
  bullets: `JOB TITLE: Backend Developer (Go)
COMPANY: Lumen Analytics
LOCATION: Lisbon
- Build APIs in Go
- PostgreSQL and Redis
- 2 days in the office`,
};

/* -------------------------------------------------------------- cases --- */

export const CASES: EvalCase[] = [
  {
    id: "job-1",
    task: "job-ad",
    about: "A plain ad: company and title in the first sentence",
    text: helio.text,
    expect: { company: "Helio Payments", title: "Junior Backend Engineer" },
  },
  {
    id: "job-2",
    task: "job-ad",
    about: "The title on its own line; other company names nearby",
    text: ADS.kestrel,
    expect: { company: "Kestrel Health", title: "Frontend Developer (React)" },
  },
  {
    id: "job-3",
    task: "job-ad",
    about: "Title first, then a dash and the company",
    text: ADS.northwind,
    expect: {
      company: "Northwind Robotics",
      title: "Graduate Software Engineer",
    },
  },
  {
    id: "job-4",
    task: "job-ad",
    about: "A recruiter's ad: the employer is not named, so no company",
    text: ADS.recruiter,
    expect: { company: "[ADD: company]", title: "Data Analyst" },
  },
  {
    id: "job-5",
    task: "job-ad",
    about: "Partner companies must not be taken for the employer",
    text: ADS.cloudy,
    expect: { company: "Cloudberry", title: "Junior DevOps Engineer" },
  },
  {
    id: "job-6",
    task: "job-ad",
    about: "A form-like ad with labels in capitals",
    text: ADS.bullets,
    expect: { company: "Lumen Analytics", title: "Backend Developer (Go)" },
  },
  {
    id: "letter-1",
    task: "letter",
    about: "Strong profile, matching job",
    profile: ada,
    job: {
      company: helio.company,
      title: helio.title,
      keywords: ["Go", "PostgreSQL", "Docker", "Kubernetes", "REST API"],
      text: helio.text,
    },
  },
  {
    id: "letter-2",
    task: "letter",
    about: "No job given: a generic letter with a company placeholder",
    profile: ada,
  },
  {
    id: "letter-3",
    task: "letter",
    about: "Frontend graduate, numbers in the facts it may reuse",
    profile: bo,
    job: {
      company: "Kestrel Health",
      title: "Frontend Developer (React)",
      keywords: ["React", "TypeScript", "Accessibility"],
      text: ADS.kestrel,
    },
  },
  {
    id: "letter-4",
    task: "letter",
    about: "Few facts: placeholders instead of invented experience",
    profile: sara,
    job: {
      company: "Brightpath client",
      title: "Data Analyst",
      keywords: ["SQL", "Looker", "Python"],
      text: ADS.recruiter,
    },
  },
  {
    id: "letter-5",
    task: "letter",
    about: "Career switcher: old job and bootcamp both count",
    profile: luca,
    job: {
      company: "Cloudberry",
      title: "Junior DevOps Engineer",
      keywords: ["Kubernetes", "Terraform", "CI/CD"],
      text: ADS.cloudy,
    },
  },
  {
    id: "linkedin-1",
    task: "linkedin",
    about: "Two experiences to rewrite",
    profile: ada,
  },
  {
    id: "linkedin-2",
    task: "linkedin",
    about: "Frontend graduate with one internship",
    profile: bo,
  },
  {
    id: "linkedin-3",
    task: "linkedin",
    about: "No experience at all",
    profile: sara,
  },
  {
    id: "linkedin-4",
    task: "linkedin",
    about: "Career switcher",
    profile: luca,
  },
];
