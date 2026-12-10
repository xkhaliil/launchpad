import type {
  Certification,
  Education,
  Experience,
  Profile,
  Project,
} from "./types";

/*
 * Entries nothing has been typed into yet. "Add" in Profile puts one on
 * screen at once; it is kept out of saving and scoring until a field is
 * filled in, so adding an entry never lowers the score or leaves an empty
 * row behind.
 */

const empty = (...values: (string | null | undefined)[]) =>
  values.every((value) => !value?.trim());
const noLines = (lines: string[]) => lines.every((line) => !line.trim());

export const isBlankExperience = (item: Experience) =>
  empty(item.company, item.title, item.location, item.start, item.end) &&
  noLines(item.bullets);

export const isBlankEducation = (item: Education) =>
  empty(item.school, item.degree, item.field, item.start, item.end, item.grade);

export const isBlankProject = (item: Project) =>
  empty(item.name, item.description, item.repoUrl, item.liveUrl) &&
  noLines(item.tech) &&
  noLines(item.bullets);

export const isBlankCertification = (item: Certification) =>
  empty(item.name, item.issuer, item.date);

/** The profile without blank entries (the same object when it has none). */
export function withoutBlankEntries(profile: Profile): Profile {
  const experiences = profile.experiences.filter(
    (item) => !isBlankExperience(item),
  );
  const educations = profile.educations.filter(
    (item) => !isBlankEducation(item),
  );
  const projects = profile.projects.filter((item) => !isBlankProject(item));
  const certifications = profile.certifications.filter(
    (item) => !isBlankCertification(item),
  );
  const languages = profile.languages.filter((item) => !empty(item.name));
  const skills = profile.skills.filter((item) => !empty(item.name));
  if (
    experiences.length === profile.experiences.length &&
    educations.length === profile.educations.length &&
    projects.length === profile.projects.length &&
    certifications.length === profile.certifications.length &&
    languages.length === profile.languages.length &&
    skills.length === profile.skills.length
  ) {
    return profile;
  }
  return {
    ...profile,
    experiences,
    educations,
    projects,
    certifications,
    languages,
    skills,
  };
}
