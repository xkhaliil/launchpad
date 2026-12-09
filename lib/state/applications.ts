"use client";

import posthog from "posthog-js";
import { event, withStatus } from "@/lib/core/applications";
import type { ApplicationStatus, JobAd } from "./types";
import { updateAppState } from "./store";

/*
 * Changes to applications (the tracker on /jobs). Saved like every other
 * edit: shown at once, written behind (lib/state/store.ts).
 */

export function updateJob(id: string, change: Partial<JobAd>) {
  updateAppState((state) => ({
    ...state,
    jobAds: state.jobAds.map((job) =>
      job.id === id ? { ...job, ...change } : job,
    ),
  }));
}

export function addJob(job: JobAd) {
  updateAppState((state) => ({ ...state, jobAds: [job, ...state.jobAds] }));
}

export function removeJob(id: string) {
  updateAppState((state) => ({
    ...state,
    jobAds: state.jobAds.filter((job) => job.id !== id),
  }));
}

export function setJobStatus(id: string, status: ApplicationStatus) {
  updateAppState((state) => ({
    ...state,
    jobAds: state.jobAds.map((job) =>
      job.id === id ? withStatus(job, status) : job,
    ),
  }));
  posthog.capture("application_status_changed", { status });
}

/** Adds a line to the application's history. */
export function logJob(id: string, kind: "note" | "email", text: string) {
  const line = text.trim();
  if (!line) return;
  updateAppState((state) => ({
    ...state,
    jobAds: state.jobAds.map((job) =>
      job.id === id
        ? { ...job, events: [...job.events, event(kind, line)] }
        : job,
    ),
  }));
}
