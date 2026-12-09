import { cleanTitle } from "./applications";
import { extractKeywords, extractSoftSkills } from "./keywords";
import type { Profile } from "./types";

/*
 * Interview preparation from a job ad and the student's own profile: each
 * requirement next to the student's evidence for it, the questions the ad
 * makes likely, and questions to ask back. Rules only, and nothing is
 * invented: evidence is quoted from the profile, or reported as missing.
 */

export type Evidence = { where: string; text: string };

export type Requirement = {
  skill: string;
  /** Up to two places in the profile that show it. */
  evidence: Evidence[];
};

export type PrepQuestion = {
  kind: "about you" | "technical" | "behavioural";
  text: string;
  /** How to answer, from the student's own material where possible. */
  hint: string;
};

export type InterviewPrep = {
  requirements: Requirement[];
  questions: PrepQuestion[];
  askThem: string[];
};

/** Everything in the profile that can show a skill, with where it is. */
function evidenceLines(profile: Profile): Evidence[] {
  return [
    ...profile.experiences.flatMap((item) =>
      item.bullets
        .filter((bullet) => bullet.trim())
        .map((bullet) => ({
          where: item.company || item.title,
          text: bullet.trim(),
        })),
    ),
    ...profile.projects.flatMap((item) => [
      ...(item.tech.length
        ? [
            {
              where: `${item.name} project`,
              text: `Built with ${item.tech.join(", ")}`,
            },
          ]
        : []),
      ...item.bullets
        .filter((bullet) => bullet.trim())
        .map((bullet) => ({
          where: `${item.name} project`,
          text: bullet.trim(),
        })),
    ]),
    ...profile.certifications.map((item) => ({
      where: "Certification",
      text: `${item.name}, ${item.issuer}`,
    })),
  ];
}

const BEHAVIOURAL: Record<string, { text: string; hint: string }> = {
  Communication: {
    text: "Tell me about a time you explained something technical to someone who was not.",
    hint: "Name the audience, what they needed to decide, and how you checked they understood.",
  },
  Teamwork: {
    text: "Tell me about a disagreement in a team and how it was resolved.",
    hint: "Stay on the facts, show you listened, and say what you would do the same way again.",
  },
  "Problem solving": {
    text: "Describe the hardest bug or problem you have tracked down.",
    hint: "Walk through how you narrowed it down, not just the fix.",
  },
  Leadership: {
    text: "Tell me about a time you took the lead without being asked.",
    hint: "Say what you set in motion and what changed because of it.",
  },
  Ownership: {
    text: "Tell me about something you owned from start to finish.",
    hint: "Cover the decisions you made alone and what you would change now.",
  },
  "Attention to detail": {
    text: "Tell me about a mistake you caught before it reached users.",
    hint: "Say how you noticed, and what you put in place so it does not happen again.",
  },
  "Time management": {
    text: "How do you handle two deadlines at once?",
    hint: "Give a real week: what you dropped, what you asked for, how it ended.",
  },
  Curiosity: {
    text: "What have you taught yourself recently, and why?",
    hint: "Pick something with a result you can show: a project, a fix, a talk.",
  },
};

/** STAR: what an interviewer listens for in a story. */
const STAR =
  "Use STAR: the Situation, your Task, the Action you took, the Result (with a number if you have one).";

export function interviewPrep(
  profile: Profile,
  job: { title: string; company: string; text: string },
): InterviewPrep {
  const lines = evidenceLines(profile);
  const skills = new Set(profile.skills.map((skill) => skill.name));
  const requirements = extractKeywords(job.text).map((skill) => {
    const evidence = lines
      .filter((line) => extractKeywords(line.text).includes(skill))
      .slice(0, 2);
    // Listed as a skill but shown nowhere: still worth saying so.
    if (evidence.length === 0 && skills.has(skill)) {
      evidence.push({
        where: "Skills",
        text: `${skill} is in your skills list`,
      });
    }
    return { skill, evidence };
  });

  const company = job.company.trim() || "this company";
  const title = cleanTitle(job.title) || "this role";
  const shown = requirements.filter((item) => item.evidence.length > 0);
  const gaps = requirements.filter((item) => item.evidence.length === 0);

  const questions: PrepQuestion[] = [
    {
      kind: "about you",
      text: "Walk me through your background.",
      hint: `Two minutes: where you are now${profile.headline ? ` (${profile.headline})` : ""}, the one experience most like this job, and why ${title} is the next step.`,
    },
    {
      kind: "about you",
      text: `Why ${company}?`,
      hint: "Name something specific: their product, a talk, a blog post, a value you share. Read their site the day before.",
    },
    {
      kind: "about you",
      text: `Why ${title}?`,
      hint: "Link what the ad asks for to what you have already done and enjoyed.",
    },
    ...shown.slice(0, 4).map((item) => ({
      kind: "technical" as const,
      text: `Tell me about something you built with ${item.skill}.`,
      hint: `Your evidence: “${item.evidence[0].text}” (${item.evidence[0].where}). Say what was hard and what you would do differently.`,
    })),
    ...gaps.slice(0, 2).map((item) => ({
      kind: "technical" as const,
      text: `This role uses ${item.skill}. How would you get up to speed?`,
      hint: "Be honest that it is new to you, then name something close you know and how you learn a tool fast.",
    })),
    ...(extractSoftSkills(job.text).length
      ? extractSoftSkills(job.text)
      : ["Problem solving", "Teamwork"]
    )
      .slice(0, 4)
      .map((skill) => ({
        kind: "behavioural" as const,
        text: BEHAVIOURAL[skill].text,
        hint: `${BEHAVIOURAL[skill].hint} ${STAR}`,
      })),
  ];

  return {
    requirements,
    questions,
    askThem: [
      "What would a good first three months look like in this role?",
      "How is the team's work reviewed and how do people get feedback?",
      `What is ${company === "this company" ? "the team" : company} working on next that this role helps with?`,
      "How do juniors usually grow here: mentoring, training, ownership?",
      "What are the next steps after this interview?",
    ],
  };
}
