"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import posthog from "posthog-js";
import { useEffect, useState } from "react";
import type { ExperienceLevel } from "@/lib/core/types";
import {
  flushSaves,
  updateAppState,
  useAppState,
  useSyncStatus,
} from "@/lib/state/store";
import { APP_NAME } from "@/lib/site";
import { toLogin } from "@/lib/state/navigate";
import { btn, Field, inputClass } from "../ui";

const roles = [
  "Backend developer",
  "Frontend developer",
  "Full-stack developer",
  "Data engineer",
  "Mobile developer",
];
const steps = ["Your goal", "About you"];

/** The first visit after signing up: two short steps, then the dashboard. */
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

function OnboardingSteps() {
  const router = useRouter();
  const { profile, account } = useAppState();
  const [step, setStep] = useState(0);
  const [role, setRole] = useState(profile.targetRole);
  const [level, setLevel] = useState<ExperienceLevel>(profile.experienceLevel);
  const [location, setLocation] = useState(profile.location);
  const [fullName, setFullName] = useState(profile.fullName);
  const [headline, setHeadline] = useState(profile.headline);
  const [github, setGithub] = useState(profile.links.github ?? "");
  const [linkedin, setLinkedin] = useState(profile.links.linkedin ?? "");
  const [saving, setSaving] = useState(false);

  const finish = async () => {
    setSaving(true);
    updateAppState((state) => ({
      ...state,
      onboarded: true,
      profile: {
        ...state.profile,
        fullName: fullName.trim(),
        headline: headline.trim() || role.trim(),
        targetRole: role.trim(),
        experienceLevel: level,
        location: location.trim(),
        email: state.profile.email || account.email,
        links: {
          ...state.profile.links,
          ...(github.trim() ? { github: github.trim() } : {}),
          ...(linkedin.trim() ? { linkedin: linkedin.trim() } : {}),
        },
      },
    }));
    await flushSaves();
    posthog.capture("onboarding_completed");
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
          Step {step + 1} of {steps.length}
        </span>
      </header>

      <main
        id="main"
        className="mx-auto w-full max-w-3xl flex-1 px-5 pt-6 pb-16"
      >
        <ol className="mb-8 grid grid-cols-2 gap-2" aria-label="Progress">
          {steps.map((label, index) => (
            <li key={label}>
              <span
                className={`block h-1 rounded-full ${index <= step ? "bg-accent" : "bg-ink/10"}`}
              />
              <span
                className={`mt-2 block text-xs ${index === step ? "font-medium" : "text-ink-muted"}`}
              >
                {label}
              </span>
            </li>
          ))}
        </ol>

        <div className="rounded-4xl border border-line bg-surface p-6 shadow-float sm:p-10">
          {step === 0 ? (
            <>
              <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">
                What are you aiming for?
              </h1>
              <p className="mt-2 text-ink-muted">
                This shapes your CV, your letters and how we score them.
              </p>
              <div className="mt-8 space-y-6">
                <div>
                  <Field
                    label="Target role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  />
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {roles.map((item) => (
                      <li key={item}>
                        <button
                          type="button"
                          aria-pressed={role === item}
                          onClick={() => setRole(item)}
                          className={`min-h-10 rounded-full px-4 text-sm transition-colors ${role === item ? "bg-ink text-paper" : "ring-1 ring-line hover:ring-ink/30"}`}
                        >
                          {item}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-medium">Level</span>
                    <select
                      className={`${inputClass} mt-1.5 h-11`}
                      value={level}
                      onChange={(e) =>
                        setLevel(e.target.value as ExperienceLevel)
                      }
                    >
                      <option value="student">Final-year student</option>
                      <option value="graduate">Graduate</option>
                      <option value="junior">Junior (0–2 years)</option>
                    </select>
                  </label>
                  <Field
                    label="Location"
                    placeholder="City, Country"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
              </div>
              <div className="mt-10 flex justify-end">
                <button
                  type="button"
                  className={btn.primary}
                  onClick={() => setStep(1)}
                  disabled={!role.trim()}
                >
                  Continue <ArrowRight className="size-4" aria-hidden />
                </button>
              </div>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">
                About you
              </h1>
              <p className="mt-2 text-ink-muted">
                The basics of your profile. You add experience, projects and
                skills next, in Profile.
              </p>
              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="Full name"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                <Field
                  label="Headline"
                  hint="Optional"
                  placeholder={role || "Backend developer"}
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                />
                <Field
                  label="GitHub"
                  hint="Optional"
                  placeholder="github.com/you"
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                />
                <Field
                  label="LinkedIn"
                  hint="Optional"
                  placeholder="linkedin.com/in/you"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                />
              </div>
              <div className="mt-10 flex flex-wrap justify-between gap-2">
                <button
                  type="button"
                  className={btn.ghost}
                  onClick={() => setStep(0)}
                >
                  <ArrowLeft className="size-4" aria-hidden /> Back
                </button>
                <button
                  type="button"
                  className={btn.accent}
                  onClick={finish}
                  disabled={!fullName.trim() || saving}
                >
                  {saving ? "Saving…" : "Go to my dashboard"}{" "}
                  <ArrowRight className="size-4" aria-hidden />
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
