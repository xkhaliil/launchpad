import { checkCv } from "@/lib/core/ats";
import { withoutBlankEntries } from "@/lib/core/entries";
import { findIssues, type Source } from "@/lib/core/consistency";
import { findCliches, WORD_LIMIT, wordCount } from "@/lib/core/cover-letter";
import { evaluate } from "@/lib/core/evaluation";
import type { Profile } from "@/lib/core/types";
import { docSpecs, LINKEDIN_FIELDS } from "./catalog";
import { linkedinTexts } from "./linkedin";
import {
  bioWorthProposing,
  githubAudit,
  githubCounts,
} from "./github-selectors";
import type { AppState } from "./types";

/*
 * Everything the screens show that is derived from the student's data. Pure
 * functions over the state, so the dashboard, the evaluation page and each
 * module always agree.
 */

export function consistencySources(state: AppState): Source[] {
  return [
    { id: "linkedin", label: "LinkedIn", values: state.sources.linkedin },
    { id: "github", label: "GitHub", values: state.sources.github },
  ];
}

export function consistencyIssues(state: AppState) {
  const { fullName, headline, location, email } = state.profile;
  return findIssues(
    { fullName, headline, location, email },
    consistencySources(state),
  );
}

export function requiredDocs(state: AppState) {
  return docSpecs.filter(
    (spec) => spec.required && (!spec.nonEuOnly || state.nonEu),
  );
}

/**
 * GitHub's share of the score: unknown until scanned, then repo health
 * (80%) and the profile bio (20%). The next step follows the pipeline:
 * scan → review → apply → improve what is left.
 */
export function githubProgress(state: AppState) {
  const counts = githubCounts(state);
  const { audit, priority } = githubAudit(state);
  const health = counts.scanned ? audit.averageScore : 0;
  // A bio that already says what the profile says needs no change.
  const bioDone =
    state.github.bio === "applied" ||
    (counts.scanned && !bioWorthProposing(state));
  const undrafted = priority.filter((name) => !state.github.proposals[name]);
  const plural = (n: number, word: string) =>
    `${n} ${word}${n === 1 ? "" : "s"}`;

  let fix: string;
  let href = "/github";
  if (!counts.connected) {
    fix = "Connect your GitHub account.";
  } else if (!counts.scanned) {
    fix = "Scan your GitHub repositories.";
  } else if (counts.pending > 0) {
    fix = `Review ${plural(counts.pending, "GitHub proposal")}.`;
  } else if (counts.approved > 0) {
    fix = `Apply ${plural(counts.approved, "approved change")} to GitHub.`;
    href = "/github#apply";
  } else if (undrafted.length > 0) {
    fix = `Draft fixes for ${plural(undrafted.length, "repo")} that need them.`;
  } else {
    fix = `Improve your weakest repo, ${audit.repos[0]?.name ?? "on GitHub"}.`;
  }

  return {
    ...counts,
    health,
    bioDone,
    fix,
    href,
    ratio: counts.scanned ? 0.8 * (health / 100) + (bioDone ? 0.2 : 0) : 0.1,
  };
}

export function coverLetterRatio(text: string) {
  if (text.trim() === "") return 0;
  return (
    0.5 +
    (wordCount(text) <= WORD_LIMIT ? 0.25 : 0) +
    (findCliches(text).length === 0 ? 0.25 : 0)
  );
}

/** The plain text the generic CV contains, for keyword matching. */
export function cvText(profile: Profile, { allFacts = false } = {}) {
  const skills = allFacts ? profile.skills : profile.skills.slice(0, 6);
  return [
    profile.headline,
    profile.summary,
    skills.map((skill) => skill.name).join(", "),
    ...profile.experiences.flatMap((item) => item.bullets),
    ...(allFacts
      ? profile.projects.flatMap((item) => [...item.tech, ...item.bullets])
      : []),
  ].join("\n");
}

export function evaluation(saved: AppState) {
  // Blank entries (just added, nothing typed) do not count yet.
  const state = { ...saved, profile: withoutBlankEntries(saved.profile) };
  const cv = checkCv(state.profile);
  const gh = githubProgress(state);
  const issues = consistencyIssues(state);
  const required = requiredDocs(state);
  const uploaded = required.filter((spec) => state.documents[spec.type]).length;
  const high = issues.filter((issue) => issue.severity === "high").length;
  const medium = issues.length - high;
  const comparable =
    Object.values(state.sources.linkedin).some(Boolean) ||
    Object.values(state.sources.github).some(Boolean);

  const linkedinLeft = LINKEDIN_FIELDS.filter(
    (field) => !state.linkedin.done.includes(field),
  );
  const linkedinText = linkedinLeft.filter(
    (field) => field !== "banner" && field !== "photo",
  );
  const written = linkedinTexts(state.profile, state.linkedinAi);
  const linkedinReady = Boolean(
    written.headline.trim() || written.about.trim(),
  );

  return evaluate([
    {
      id: "cv",
      label: "CV & ATS",
      ratio: cv.score / 100,
      fix: cv.checks.find((check) => !check.passed)?.fix ?? "Export your CV.",
      href: "/cv",
    },
    {
      id: "github",
      label: "GitHub",
      ratio: gh.ratio,
      fix: gh.fix,
      href: gh.href,
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      ratio: state.linkedin.done.length / LINKEDIN_FIELDS.length,
      // Based on the texts the LinkedIn screen really shows.
      fix: !linkedinReady
        ? "Fill in your profile so your LinkedIn texts can be written."
        : linkedinText.length > 0
          ? `Copy ${linkedinText.length} LinkedIn text${linkedinText.length === 1 ? "" : "s"} to your profile and mark ${linkedinText.length === 1 ? "it" : "them"} done.`
          : "Make your LinkedIn banner and photo.",
      href: linkedinReady ? "/linkedin" : "/profile",
    },
    {
      id: "coverLetters",
      label: "Cover letters",
      ratio: coverLetterRatio(state.coverLetter),
      fix:
        state.coverLetter.trim() === ""
          ? "Draft your cover letter."
          : findCliches(state.coverLetter).length > 0
            ? "Replace the clichés in your cover letter."
            : "Keep your cover letter under 250 words.",
      href: "/jobs?ad=generic",
    },
    {
      id: "website",
      label: "Personal website",
      // A draft counts a little once it has an address.
      ratio: state.website.published
        ? 1
        : state.website.subdomain.trim()
          ? 0.3
          : 0,
      fix: "Publish your personal website.",
      href: "/website",
    },
    {
      id: "documents",
      label: "Documents",
      ratio: required.length === 0 ? 1 : uploaded / required.length,
      fix: `Upload ${required.length - uploaded} missing document${required.length - uploaded === 1 ? "" : "s"}.`,
      href: "/documents",
    },
    {
      id: "consistency",
      label: "Consistency",
      // Nothing to compare yet is not the same as everything matching.
      ratio: comparable ? 1 - high * 0.4 - medium * 0.2 : 0.5,
      fix: comparable
        ? `Fix ${issues.length} mismatch${issues.length === 1 ? "" : "es"} between your profile and other platforms.`
        : "Connect GitHub so your profile can be compared with it.",
      href: comparable ? "/dashboard" : "/github",
    },
  ]);
}

/** "Oct 28" for the first saved score. */
export function sinceLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

/**
 * Enough in the profile to write from: a headline and either a summary or
 * an experience. Before that, generated texts would be mostly empty.
 */
export function profileHasContent(profile: Profile): boolean {
  return (
    profile.headline.trim() !== "" &&
    (profile.summary.trim() !== "" || profile.experiences.length > 0)
  );
}

/**
 * Whether a CV (or website) built now would show something: a name and at
 * least one part, whichever it is. A student with education and projects
 * but no job yet has a CV.
 */
export function cvHasContent(withBlanks: Profile): boolean {
  const profile = withoutBlankEntries(withBlanks);
  return (
    profile.fullName.trim() !== "" &&
    (profile.headline.trim() !== "" ||
      profile.summary.trim() !== "" ||
      profile.experiences.length > 0 ||
      profile.educations.length > 0 ||
      profile.projects.length > 0 ||
      profile.skills.length > 0)
  );
}

/** Share of the profile that is filled in, 0 to 100. */
export function profileCompleteness(profile: Profile): number {
  const checks = [
    profile.fullName,
    profile.headline,
    profile.summary.length >= 150,
    profile.location,
    profile.email,
    profile.phone,
    profile.links.github || profile.links.linkedin,
    profile.experiences.length > 0,
    profile.projects.length > 0,
    profile.educations.length > 0,
    profile.skills.length >= 5,
    profile.languages.length > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

/**
 * The numbers the app chrome shows (sidebar, top bar, bottom bar), computed
 * once from the student's data so every place agrees.
 */
export function appMetrics(state: AppState) {
  const result = evaluation(state);
  const points = (id: string) => {
    const area = result.areas.find((item) => item.id === id);
    return area ? Math.round((area.points / area.max) * 100) : 0;
  };
  const gh = githubProgress(state);
  const required = requiredDocs(state);
  const uploaded = required.filter((spec) => state.documents[spec.type]).length;
  return {
    readiness: result.total,
    readinessDelta: state.history.length
      ? result.total - state.history[0].score
      : 0,
    since: state.history.length ? sinceLabel(state.history[0].at) : "",
    profile: profileCompleteness(state.profile),
    ats: checkCv(state.profile).score,
    letters: points("coverLetters"),
    jobs: state.jobAds.length,
    tailored: state.jobAds.filter((job) => job.tailored).length,
    linkedinDone: state.linkedin.done.length,
    linkedinTotal: LINKEDIN_FIELDS.length,
    github: {
      scanned: gh.scanned,
      health: gh.health,
      toReview: gh.pending,
      toApply: gh.approved,
    },
    published: state.website.published,
    docsUploaded: uploaded,
    docsRequired: required.length,
    mismatches: consistencyIssues(state).length,
  };
}

export type AppMetrics = ReturnType<typeof appMetrics>;
