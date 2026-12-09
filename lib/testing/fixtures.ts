import type { Profile } from "@/lib/core/types";
import { emptyState } from "@/lib/state/empty";
import type { AppState, JobAd } from "@/lib/state/types";

/*
 * Sample data for tests only (made up). The app itself never uses it: new
 * accounts start empty.
 */

export const sampleProfile: Profile = {
  fullName: "Ada Lovelace",
  headline: "Backend developer",
  summary:
    "Final-year computer science student who builds backend services in Go and Python. Interned on a logistics API used by 40k lookups a day, and enjoys making slow systems fast.",
  location: "Berlin, Germany",
  email: "ada.lovelace@example.com",
  phone: "+49 30 1234 5678",
  links: {
    github: "github.com/ada-lovelace",
    linkedin: "linkedin.com/in/ada-lovelace",
  },
  targetRole: "Backend developer",
  experienceLevel: "student",
  experiences: [
    {
      id: "exp-northwind",
      company: "Northwind Logistics",
      title: "Software Engineering Intern",
      location: "Berlin",
      start: "2025-03",
      end: "2025-09",
      bullets: [
        "Built a REST API in Go that serves 40k shipment lookups a day",
        "Cut report generation from 12 to 3 minutes by moving queries to PostgreSQL views",
        "Wrote integration tests for the billing service",
      ],
    },
    {
      id: "exp-tutor",
      company: "TU Berlin",
      title: "Teaching Assistant, Algorithms",
      location: "Berlin",
      start: "2024-10",
      end: "2025-02",
      bullets: [
        "Ran weekly tutorials for 30 students",
        "Responsible for grading assignments",
      ],
    },
  ],
  projects: [
    {
      id: "proj-route",
      name: "route-planner",
      description: "Route planner for campus buses.",
      tech: ["Go", "PostgreSQL", "Docker"],
      repoUrl: "github.com/ada-lovelace/route-planner",
      bullets: ["Designed a routing service that answers in under 50 ms"],
    },
    {
      id: "proj-study",
      name: "study-buddy",
      description: "Shared study plans for student groups.",
      tech: ["TypeScript", "React", "Supabase"],
      repoUrl: "github.com/ada-lovelace/study-buddy",
      liveUrl: "study-buddy.example.com",
      bullets: ["Shipped to 120 classmates in the first term"],
    },
  ],
  educations: [
    {
      id: "edu-tu",
      school: "TU Berlin",
      degree: "BSc",
      field: "Computer Science",
      start: "2022-10",
      end: "2026-03",
      grade: "1.7",
    },
  ],
  skills: [
    { name: "Go", category: "language" },
    { name: "Python", category: "language" },
    { name: "TypeScript", category: "language" },
    { name: "PostgreSQL", category: "tool" },
    { name: "Docker", category: "tool" },
    { name: "Git", category: "tool" },
    { name: "React", category: "framework" },
    { name: "REST API", category: "other" },
  ],
  languages: [
    { name: "English", level: "C1" },
    { name: "German", level: "B2" },
  ],
  certifications: [
    {
      id: "cert-aws",
      name: "AWS Certified Cloud Practitioner",
      issuer: "Amazon Web Services",
      date: "2025-06",
    },
  ],
};

export const sampleJobAds: JobAd[] = [
  {
    id: "job-helio",
    company: "Helio Payments",
    title: "Junior Backend Engineer",
    text: "Helio Payments is hiring a Junior Backend Engineer in Berlin. You will build payment services in Go, store data in PostgreSQL and ship with Docker and Kubernetes. Experience with REST APIs and CI/CD is a plus. You know your way around Git and Linux.",
    addedOn: "2026-11-10",
    tailored: true,
    url: "https://jobs.example.com/helio/junior-backend",
    status: "applied",
    location: "Berlin",
    workMode: "hybrid",
    salary: "",
    contact: "Ana Rivera",
    notes: "",
    prepNotes: "",
    deadline: null,
    appliedOn: "2026-11-12",
    interviewAt: null,
    events: [
      {
        at: "2026-11-10T09:00:00.000Z",
        kind: "added",
        text: "Saved the job ad",
      },
      {
        at: "2026-11-12T09:00:00.000Z",
        kind: "status",
        text: "Moved to Applied",
      },
    ],
  },
  {
    id: "job-kite",
    company: "Kite Mobility",
    title: "Graduate Software Engineer",
    text: "Kite Mobility is looking for a graduate software engineer to join our platform team. We work in Python and TypeScript with React on the front end, run on AWS and use Terraform for infrastructure. Bonus: Kafka or Redis.",
    addedOn: "2026-11-14",
    tailored: false,
    url: "",
    status: "saved",
    location: "",
    workMode: null,
    salary: "",
    contact: "",
    notes: "",
    prepNotes: "",
    deadline: null,
    appliedOn: null,
    interviewAt: null,
    events: [],
  },
];

/** A signed-in student with the sample profile. */
export function sampleState(): AppState {
  const state = emptyState(sampleProfile.email);
  return {
    ...state,
    onboarded: true,
    profile: structuredClone(sampleProfile),
    sources: {
      linkedin: {
        fullName: "Ada Lovelace",
        headline: "Full-stack dev | Go & Python",
        location: "Berlin",
      },
      github: {},
    },
    linkedin: { ...state.linkedin, done: ["skills"] },
    jobAds: structuredClone(sampleJobAds),
  };
}
