import { WORD_LIMIT } from "./cover-letter";

/*
 * Prompts for the writing tasks (plan.md, section 6.0). The repo prompt is
 * gitms's, in lib/core/github/prompt.ts. Every prompt repeats the one rule
 * that matters most: only the facts given, placeholders for the rest.
 */

const FACTS_RULE = `Use only the facts given. Never invent an employer, project, date, number, grade, skill, tool, result or reason. When the text needs something the facts do not give, write a placeholder in square brackets that starts with ADD:, for example [ADD: one reason this team interests you].`;

export const LETTER_SYSTEM_PROMPT = `You write cover letters for computer-science graduates applying for developer jobs.

${FACTS_RULE}

- ${WORD_LIMIT - 70} to ${WORD_LIMIT} words, 3 or 4 short paragraphs, plain English, first person.
- Open with "Dear hiring team at <company>," or, when no company is given, "Dear hiring team at [ADD: company],".
- Lead with the student's strongest fact for this role: a project or experience with its result.
- Use at most three of the job's keywords, only where the facts show the student has them.
- No clichés: "I am writing to apply", "passionate about", "hard-working", "team player", "fast learner", "think outside the box", "to whom it may concern".
- Stop after the last paragraph: no sign-off and no name. The app adds them.

Reply with the letter text only.`;

export const LINKEDIN_SYSTEM_PROMPT = `You write LinkedIn profile texts for computer-science graduates looking for their first developer job.

${FACTS_RULE}

Reply with one JSON object only, with these keys:
- "headline": at most 200 characters. The target role, then two or three of the student's real skills or strengths, separated by " | ".
- "about": at most 1,800 characters, 3 or 4 short paragraphs separated by blank lines, first person, plain English. What they build, their best evidence, what they are looking for. End with [ADD: preferred locations or remote] unless the facts say.
- "experience": an array with one string per experience, in the order given. Each string is 2 to 4 lines starting with "• ", rewritten from that experience's own bullets only.

No clichés ("passionate", "hard-working", "team player", "results-driven", "guru", "ninja").`;

export const JOB_AD_SYSTEM_PROMPT = `You read job ads. Reply with one JSON object only: {"company": string or null, "title": string or null}. "company" is the hiring company's name and "title" the job title, both exactly as the ad states them. Use null for anything the ad does not state.`;

/**
 * Reading a CV into profile fields (lib/server/ai/writer.ts, readCv). The
 * answer is checked against the CV afterwards (lib/core/cv-import.ts):
 * anything not in it is dropped.
 */
export const CV_SYSTEM_PROMPT = `You read CVs and copy their content into fields. You never add, guess, improve or translate anything: every value is copied from the CV as it is written.

Reply with one JSON object only:
{"fullName": string|null, "headline": string|null, "email": string|null, "phone": string|null, "location": string|null,
 "links": {"linkedin": string|null, "github": string|null, "website": string|null},
 "summary": string|null,
 "experiences": [{"title": string, "company": string, "location": string|null, "start": string|null, "end": string|null, "bullets": string[]}],
 "educations": [{"school": string, "degree": string|null, "field": string|null, "start": string|null, "end": string|null, "grade": string|null}],
 "projects": [{"name": string, "description": string|null, "tech": string[], "url": string|null, "bullets": string[]}],
 "skills": string[],
 "languages": [{"name": string, "level": string|null}],
 "certifications": [{"name": string, "issuer": string|null, "date": string|null}]}

Rules:
- Use null or [] for anything the CV does not state.
- "headline" is the short title under the name (for example "Backend developer"), only if the CV has one.
- "experiences" are jobs, internships and working student roles, newest first. "bullets" are the lines describing each one, copied word for word without the bullet symbol.
- Dates: "YYYY-MM" when the month is given, "YYYY" when only the year is. "end" is "present" for a current role or study.
- "skills": each technology or skill named in the CV, one per item, spelled as in the CV.
- Keep the CV's language.`;

/** Appended to gitms's repo prompt: the answer's shape. */
export const REPO_OUTPUT_FORMAT = `# Output

Reply with one JSON object only, with these keys:
{"description": string, "topics": string[], "readme": string, "confidence": "high" | "medium" | "low", "reasoning": string, "unknowns": string[]}

"reasoning" is one sentence naming the files the description is based on. "unknowns" lists what the evidence did not settle.`;

export function letterMessage(input: {
  facts: string;
  targetRole: string;
  job?: { company: string; title: string; keywords: string[]; text: string };
}): string {
  const job = input.job
    ? [
        "# The job",
        `Company: ${input.job.company}`,
        `Role: ${input.job.title}`,
        input.job.keywords.length
          ? `Keywords from the ad: ${input.job.keywords.join(", ")}`
          : "",
        "",
        "The ad (an excerpt):",
        input.job.text.slice(0, 4000),
      ]
    : [
        "# The job",
        `No specific ad: a letter for ${input.targetRole || "developer"} roles that the student can adapt. Use [ADD: company] for the company.`,
      ];
  return [
    "# The student's facts",
    input.facts,
    "",
    ...job.filter((part) => part !== ""),
  ].join("\n");
}

export function linkedinMessage(facts: string, experiences: number): string {
  return [
    "# The student's facts",
    facts,
    "",
    `Write the headline, the about text and ${experiences} experience text${experiences === 1 ? "" : "s"}.`,
  ].join("\n");
}

/** Feedback for a second try when a draft used numbers from nowhere. */
export function numbersFeedback(numbers: string[]): string {
  return `\n\nYour previous draft used numbers that are not in the facts: ${numbers.join(", ")}. Write it again without them; use a placeholder if a number is needed.`;
}
