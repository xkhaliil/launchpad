"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  Plus,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import posthog from "posthog-js";
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  type CvImport,
  guessRole,
  importCounts,
  mergeImport,
} from "@/lib/core/cv-import";
import {
  ONBOARDING_LENGTH,
  type OnboardingVariant,
} from "@/lib/core/experiments";
import {
  DEGREES,
  FIELDS_OF_STUDY,
  KNOWN_SKILLS,
  matchStart,
  POPULAR_ROLES,
  ROLES,
  roleByTitle,
  skillCategory,
} from "@/lib/core/roles";
import type {
  Education,
  ExperienceLevel,
  Profile,
  Skill,
} from "@/lib/core/types";
import { toLogin } from "@/lib/state/navigate";
import {
  flushSaves,
  newId,
  updateAppState,
  useAppState,
  useSyncStatus,
} from "@/lib/state/store";
import { APP_NAME } from "@/lib/site";
import { Combobox } from "../combobox";
import { CvImporter } from "../cv-import";
import {
  HeadlineField,
  ListField,
  LocationField,
  RoleField,
} from "../profile-fields";
import { btn, Field } from "../ui";
import { ConnectGithub } from "./github-connect";

/*
 * The first visit after signing up: their CV (optional: it fills in what
 * it can), what the student aims for, who they are, their degree, GitHub
 * (optional) and their skills. Each step is
 * saved when it is left, so a reload loses nothing; the last one opens
 * the dashboard. Everything here can be changed later in Profile.
 */

type StepId = "cv" | "goal" | "about" | "education" | "github" | "skills";

const STEP_LABELS: Record<StepId, string> = {
  cv: "Your CV",
  goal: "Your goal",
  about: "About you",
  education: "Education",
  github: "GitHub",
  skills: "Skills",
};

/**
 * The steps each A/B variant shows (lib/core/experiments.ts): "short"
 * leaves Education and GitHub for later, from the dashboard.
 */
const FLOWS: Record<OnboardingVariant, StepId[]> = {
  control: ["cv", "goal", "about", "education", "github", "skills"],
  short: ["cv", "goal", "about", "skills"],
};

const LEVELS: { id: ExperienceLevel; label: string; detail: string }[] = [
  { id: "student", label: "Final-year student", detail: "Graduating soon" },
  { id: "graduate", label: "Graduate", detail: "Degree done, first job next" },
  { id: "junior", label: "Junior", detail: "Up to 2 years of work" },
];

/** For roles outside the list. */
const COMMON_SKILLS = [
  "Git",
  "SQL",
  "Python",
  "JavaScript",
  "TypeScript",
  "Java",
  "Linux",
  "Docker",
  "REST API",
  "Agile",
];

export function OnboardingScreen() {
  const status = useSyncStatus();

  useEffect(() => {
    if (status.phase === "signed-out") toLogin("/onboarding");
  }, [status.phase]);

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      {status.phase === "ready" ? (
        <OnboardingSteps />
      ) : (
        <div className="mx-auto w-full max-w-3xl px-5 pt-24" aria-busy="true">
          <div className="h-64 animate-pulse rounded-4xl bg-ink/5" />
        </div>
      )}
    </div>
  );
}

function saveProfile(patch: Partial<Profile>) {
  updateAppState((state) => ({
    ...state,
    profile: { ...state.profile, ...patch },
  }));
}

function OnboardingSteps() {
  const router = useRouter();
  const { profile, account, github, experiments } = useAppState();
  // A copy saved before experiments existed has none: the control.
  const variant: OnboardingVariant = experiments?.onboardingLength ?? "control";
  const flow = FLOWS[variant];
  const [step, setStep] = useState(0);
  const current = flow[Math.min(step, flow.length - 1)];
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const [role, setRole] = useState(profile.targetRole);
  const [level, setLevel] = useState<ExperienceLevel>(profile.experienceLevel);
  const [fullName, setFullName] = useState(profile.fullName);
  const [location, setLocation] = useState(profile.location);
  const [headline, setHeadline] = useState(profile.headline);
  const [phone, setPhone] = useState(profile.phone);
  const [linkedin, setLinkedin] = useState(profile.links.linkedin ?? "");
  const [githubLink, setGithubLink] = useState(profile.links.github ?? "");
  const [education, setEducation] = useState<Education>(
    () =>
      profile.educations[0] ?? {
        id: newId(),
        school: "",
        degree: "",
        field: "",
        start: "",
        end: null,
      },
  );
  const [skills, setSkills] = useState<Skill[]>(profile.skills);
  const [finishing, setFinishing] = useState(false);

  // A new step: start at its top, with its heading read out.
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo({ top: 0 });
    heading.current?.focus();
  }, [step]);

  // The variant goes with every event (when analytics is allowed), so
  // PostHog can compare the two flows too.
  useEffect(() => {
    posthog.register({ [`$feature/${ONBOARDING_LENGTH.key}`]: variant });
    posthog.capture("$feature_flag_called", {
      $feature_flag: ONBOARDING_LENGTH.key,
      $feature_flag_response: variant,
    });
  }, [variant]);

  const go = (to: number) => {
    moved.current = true;
    setStep(to);
  };

  const connection = github.connection;
  const hasEducation = Boolean(
    education.school.trim() ||
    education.degree.trim() ||
    education.field.trim(),
  );

  /** What each step keeps when it is left, forwards or back. */
  const save = () => {
    if (current === "goal") {
      saveProfile({ targetRole: role.trim(), experienceLevel: level });
    } else if (current === "about") {
      saveProfile({
        fullName: fullName.trim(),
        location: location.trim(),
        headline: headline.trim() || role.trim(),
        phone: phone.trim(),
        email: profile.email || account.email,
        links: {
          ...profile.links,
          ...(linkedin.trim() ? { linkedin: linkedin.trim() } : {}),
        },
      });
    } else if (current === "education" && hasEducation) {
      const entry = {
        ...education,
        school: education.school.trim(),
        degree: education.degree.trim(),
        field: education.field.trim(),
        end: education.end || null,
      };
      saveProfile({
        educations: [
          entry,
          ...profile.educations.filter((item) => item.id !== entry.id),
        ],
      });
    } else if (current === "github") {
      const link =
        githubLink.trim() ||
        (connection ? `github.com/${connection.login}` : "");
      saveProfile({
        links: { ...profile.links, ...(link ? { github: link } : {}) },
        // GitHub knows where they are when the profile does not yet.
        ...(!profile.location && connection?.location
          ? { location: connection.location }
          : {}),
      });
    } else if (current === "skills") {
      saveProfile({ skills });
    }
  };

  /** The checked CV: fills what is empty, then on to the goal. */
  const applyCv = (cv: CvImport) => {
    const { profile: merged } = mergeImport(profile, cv, newId);
    saveProfile(merged);
    // A big change: saved now, not after the usual pause.
    void flushSaves();
    setFullName(merged.fullName);
    setLocation(merged.location);
    setHeadline(merged.headline);
    setPhone(merged.phone);
    setLinkedin(merged.links.linkedin ?? "");
    setGithubLink(merged.links.github ?? "");
    if (merged.educations[0]) setEducation(merged.educations[0]);
    setSkills(merged.skills);
    if (!role.trim()) setRole(guessRole(cv));
    const counts = importCounts(cv);
    posthog.capture("cv_imported", {
      where: "onboarding",
      experiences: counts.experiences,
      educations: counts.educations,
      skills: counts.skills,
    });
    go(1);
  };

  const next = () => {
    save();
    go(step + 1);
  };
  const back = () => {
    save();
    go(step - 1);
  };

  const finish = async () => {
    setFinishing(true);
    save();
    updateAppState((state) => ({ ...state, onboarded: true }));
    await flushSaves();
    posthog.capture("onboarding_completed", {
      role: role.trim(),
      level,
      skills: skills.length,
      education: hasEducation,
      github: connection !== null,
      variant,
    });
    router.push("/dashboard");
  };

  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-5">
        <Link
          href="/"
          className="text-[22px] leading-none font-medium tracking-tight"
        >
          {APP_NAME}
        </Link>
        <span className="text-sm text-ink-muted">
          Step {step + 1} of {flow.length}
        </span>
      </header>

      <main
        id="main"
        className="mx-auto w-full max-w-3xl flex-1 px-5 pt-6 pb-16"
      >
        <ol
          className={`mb-8 grid gap-2 ${flow.length === 4 ? "grid-cols-4" : "grid-cols-6"}`}
          aria-label="Progress"
        >
          {flow.map((id, index) => (
            <li key={id} aria-current={index === step ? "step" : undefined}>
              <span
                className={`block h-1 rounded-full transition-colors ${index <= step ? "bg-accent" : "bg-ink/10"}`}
              />
              <span
                className={`mt-2 block truncate text-xs ${index === step ? "font-medium" : "text-ink-muted"}`}
              >
                {STEP_LABELS[id]}
              </span>
            </li>
          ))}
        </ol>

        <div className="rounded-4xl border border-line bg-surface p-6 shadow-float sm:p-10">
          {current === "cv" ? (
            <Step
              heading={heading}
              title="Start from your CV"
              badge="Optional"
              intro="Upload your CV and Launchpad fills in what it says. You check everything before it is used, and can skip this and do it later in Profile."
            >
              <CvImporter
                applyLabel="Use these details"
                skipLabel="Skip, I will fill it in"
                onSkip={() => go(1)}
                onApply={applyCv}
              />
            </Step>
          ) : current === "goal" ? (
            <Step
              heading={heading}
              title="What are you aiming for?"
              intro="This shapes your CV, your letters and how we score them."
            >
              <RoleField value={role} onChange={setRole} />
              <div className="mt-3">
                <p className="text-xs text-ink-muted">
                  Popular, or type to search {ROLES.length} roles:
                </p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {POPULAR_ROLES.map((item) => (
                    <li key={item}>
                      <Chip
                        selected={role === item}
                        onClick={() => setRole(item)}
                      >
                        {item}
                      </Chip>
                    </li>
                  ))}
                </ul>
              </div>
              <fieldset className="mt-8">
                <legend className="text-sm font-medium">
                  Where you are now
                </legend>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {LEVELS.map((item) => (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer flex-col rounded-2xl px-4 py-3 ring-1 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
                        level === item.id
                          ? "bg-ink/4 ring-ink"
                          : "ring-line hover:ring-ink/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="level"
                        value={item.id}
                        checked={level === item.id}
                        onChange={() => setLevel(item.id)}
                        className="sr-only"
                      />
                      <span className="text-[15px] font-medium">
                        {item.label}
                      </span>
                      <span className="text-sm text-ink-muted">
                        {item.detail}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <Footer>
                <BackButton onClick={back} />
                <button
                  type="button"
                  className={btn.primary}
                  onClick={next}
                  disabled={!role.trim()}
                >
                  Continue <ArrowRight className="size-4" aria-hidden />
                </button>
              </Footer>
            </Step>
          ) : current === "about" ? (
            <Step
              heading={heading}
              title="About you"
              intro="The basics employers see first, on your CV, LinkedIn and website."
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="Full name"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                <LocationField
                  value={location}
                  onChange={setLocation}
                  hint="Where you live or want to work"
                />
                <HeadlineField
                  className="sm:col-span-2"
                  value={headline}
                  onChange={setHeadline}
                  role={role}
                  level={level}
                  location={location}
                  skills={skills.map((skill) => skill.name)}
                />
                <Field
                  label="Phone"
                  hint="Optional"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <Field
                  label="LinkedIn"
                  hint="Optional"
                  placeholder="linkedin.com/in/you"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                />
              </div>
              <Footer>
                <BackButton onClick={back} />
                <button
                  type="button"
                  className={btn.primary}
                  onClick={next}
                  disabled={!fullName.trim()}
                >
                  Continue <ArrowRight className="size-4" aria-hidden />
                </button>
              </Footer>
            </Step>
          ) : current === "education" ? (
            <Step
              heading={heading}
              title="Your education"
              intro="Most graduate roles ask for it. Add your main degree here; more can go in Profile later."
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  className="sm:col-span-2"
                  label="School or university"
                  value={education.school}
                  onChange={(e) =>
                    setEducation({ ...education, school: e.target.value })
                  }
                />
                <ListField
                  label="Degree"
                  list={DEGREES}
                  placeholder="Bachelor of Science (BSc)"
                  value={education.degree}
                  onChange={(degree) => setEducation({ ...education, degree })}
                />
                <ListField
                  label="Field of study"
                  list={FIELDS_OF_STUDY}
                  placeholder="Computer Science"
                  value={education.field}
                  onChange={(field) => setEducation({ ...education, field })}
                />
                <Field
                  label="Start"
                  type="month"
                  value={education.start}
                  onChange={(e) =>
                    setEducation({ ...education, start: e.target.value })
                  }
                />
                <Field
                  label="End"
                  type="month"
                  hint="Expected is fine"
                  value={education.end ?? ""}
                  onChange={(e) =>
                    setEducation({ ...education, end: e.target.value || null })
                  }
                />
              </div>
              <Footer>
                <BackButton onClick={back} />
                <button
                  type="button"
                  className={hasEducation ? btn.primary : btn.secondary}
                  onClick={next}
                >
                  {hasEducation ? "Continue" : "Skip for now"}
                  <ArrowRight className="size-4" aria-hidden />
                </button>
              </Footer>
            </Step>
          ) : current === "github" ? (
            <Step
              heading={heading}
              title="Connect GitHub"
              badge="Optional"
              intro="Launchpad checks your repositories and suggests fixes that make them look professional. Nothing changes on GitHub without your approval."
            >
              {connection ? (
                <div className="flex gap-3 rounded-2xl bg-success-soft p-4 text-success">
                  <CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
                  <div>
                    <p className="font-medium">
                      Connected as @{connection.login}
                    </p>
                    <p className="mt-0.5 text-sm text-ink/70">
                      Your repositories are being checked. The results wait for
                      you in GitHub, and their languages are suggested in the
                      next step.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <ConnectGithub embedded />
                  <div className="mt-8 border-t border-line pt-6">
                    <Field
                      label="Or only add your profile link"
                      hint="Optional"
                      placeholder="github.com/you"
                      value={githubLink}
                      onChange={(e) => setGithubLink(e.target.value)}
                    />
                  </div>
                </>
              )}
              <Footer>
                <BackButton onClick={back} />
                <button
                  type="button"
                  className={
                    connection || githubLink.trim()
                      ? btn.primary
                      : btn.secondary
                  }
                  onClick={next}
                >
                  {connection || githubLink.trim()
                    ? "Continue"
                    : "Skip for now"}
                  <ArrowRight className="size-4" aria-hidden />
                </button>
              </Footer>
            </Step>
          ) : (
            <Step
              heading={heading}
              title="Your skills"
              intro="Pick the ones you could talk about in an interview. They go on your CV and are matched against job ads."
            >
              <SkillPicker
                role={role}
                skills={skills}
                onChange={setSkills}
                fromGithub={githubLanguages(github.repos)}
                checking={connection !== null && github.repos.length === 0}
              />
              <Footer>
                <BackButton onClick={back} />
                <button
                  type="button"
                  className={btn.accent}
                  onClick={finish}
                  disabled={finishing}
                >
                  {finishing ? "Saving…" : "Go to my dashboard"}
                  <ArrowRight className="size-4" aria-hidden />
                </button>
              </Footer>
            </Step>
          )}
        </div>
        <p className="mt-4 text-center text-sm text-ink-muted">
          Everything here can be changed later in Profile.
        </p>
      </main>
    </>
  );
}

function Step({
  heading,
  title,
  badge,
  intro,
  children,
}: {
  heading: RefObject<HTMLHeadingElement | null>;
  title: string;
  badge?: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <>
      <h1
        ref={heading}
        tabIndex={-1}
        className="flex flex-wrap items-center gap-3 text-3xl font-medium tracking-tight outline-none sm:text-4xl"
      >
        {title}
        {badge ? (
          <span className="rounded-full bg-ink/6 px-2.5 py-1 text-xs font-medium tracking-normal text-ink-muted">
            {badge}
          </span>
        ) : null}
      </h1>
      <p className="mt-2 max-w-xl text-ink-muted">{intro}</p>
      <div className="mt-8">{children}</div>
    </>
  );
}

function Footer({ children }: { children: ReactNode }) {
  return (
    <div className="mt-10 flex flex-wrap items-center justify-between gap-2">
      {children}
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className={btn.ghost} onClick={onClick}>
      <ArrowLeft className="size-4" aria-hidden /> Back
    </button>
  );
}

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        selected ? "bg-ink text-paper" : "ring-1 ring-line hover:ring-ink/30"
      }`}
    >
      {children}
    </button>
  );
}

/** The languages of the student's own repositories, most used first. */
function githubLanguages(
  repos: { language: string | null; isFork: boolean }[],
): string[] {
  const count = new Map<string, number>();
  for (const repo of repos) {
    if (repo.isFork || !repo.language) continue;
    count.set(repo.language, (count.get(repo.language) ?? 0) + 1);
  }
  return [...count.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([language]) => language);
}

function SkillPicker({
  role,
  skills,
  onChange,
  fromGithub,
  checking,
}: {
  role: string;
  skills: Skill[];
  onChange: (skills: Skill[]) => void;
  fromGithub: string[];
  checking: boolean;
}) {
  const [typed, setTyped] = useState("");
  const has = (name: string) =>
    skills.some((skill) => skill.name.toLowerCase() === name.toLowerCase());
  const add = (name: string) => {
    const clean = name.trim();
    if (!clean || has(clean)) return;
    onChange([...skills, { name: clean, category: skillCategory(clean) }]);
  };
  const remove = (name: string) =>
    onChange(skills.filter((skill) => skill.name !== name));
  const toggle = (name: string) => (has(name) ? remove(name) : add(name));

  const info = roleByTitle(role);
  const suggested = info?.skills ?? COMMON_SKILLS;
  const github = fromGithub.filter(
    (name) =>
      !suggested.some((item) => item.toLowerCase() === name.toLowerCase()),
  );

  return (
    <div className="space-y-7">
      <section aria-labelledby="skills-mine">
        <h2 id="skills-mine" className="text-sm font-medium">
          Added{" "}
          <span className="font-normal text-ink-muted">
            · {skills.length} {skills.length === 1 ? "skill" : "skills"}
            {skills.length < 6 ? ", aim for 6 to 12" : ""}
          </span>
        </h2>
        {skills.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">
            None yet. Tap the suggestions below, or add your own.
          </p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-2">
            {skills.map((skill) => (
              <li key={skill.name}>
                <span className="inline-flex min-h-9 items-center gap-1 rounded-full bg-ink py-1 pr-1 pl-3.5 text-sm text-paper">
                  {skill.name}
                  <button
                    type="button"
                    onClick={() => remove(skill.name)}
                    aria-label={`Remove ${skill.name}`}
                    className="grid size-7 place-items-center rounded-full hover:bg-paper/15 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <SkillGroup
        title={
          info
            ? `Often asked for ${info.title.toLowerCase()} roles`
            : "Common skills"
        }
        names={suggested}
        has={has}
        toggle={toggle}
      />

      {github.length > 0 ? (
        <SkillGroup
          title="From your GitHub repositories"
          names={github}
          has={has}
          toggle={toggle}
        />
      ) : checking ? (
        <p className="text-sm text-ink-muted">
          Checking your GitHub repositories: their languages show here when it
          is done.
        </p>
      ) : null}

      <form
        onSubmit={(event) => {
          // Enter with no suggestion highlighted adds what was typed.
          event.preventDefault();
          add(typed);
          setTyped("");
        }}
        className="flex items-end gap-2"
      >
        <Combobox
          className="flex-1"
          label="Add your own"
          autoHighlight
          placeholder="Start typing, e.g. Spring Boot"
          value={typed}
          onChange={setTyped}
          onPick={(name) => {
            add(name);
            setTyped("");
          }}
          options={
            typed.trim()
              ? matchStart(
                  KNOWN_SKILLS.filter((name) => !has(name)),
                  typed,
                ).map((name) => ({ value: name }))
              : []
          }
        />
        <button
          type="submit"
          className={`${btn.secondary} h-11`}
          disabled={!typed.trim()}
        >
          <Plus className="size-4" aria-hidden /> Add
        </button>
      </form>
    </div>
  );
}

function SkillGroup({
  title,
  names,
  has,
  toggle,
}: {
  title: string;
  names: string[];
  has: (name: string) => boolean;
  toggle: (name: string) => void;
}) {
  return (
    <section>
      <h2 className="text-sm font-medium">{title}</h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        {names.map((name) => (
          <li key={name}>
            <Chip selected={has(name)} onClick={() => toggle(name)}>
              {has(name) ? (
                <Check className="size-3.5" aria-hidden />
              ) : (
                <Plus className="size-3.5" aria-hidden />
              )}
              {name}
            </Chip>
          </li>
        ))}
      </ul>
    </section>
  );
}
