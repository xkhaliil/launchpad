"use client";

import { useEffect, useState } from "react";
import { demoNow } from "@/lib/state/clock";
import { healthBand } from "@/lib/state/github-selectors";
import type { ProposalStatus, RepoSummary } from "@/lib/core/github/types";

/* Small pieces shared by the GitHub list and the repo page. */

export function relativeTime(iso: string | null, now = demoNow()): string {
  if (!iso) return "never";
  const minutes = Math.round((now - Date.parse(iso)) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 31) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.round(days / 30.4);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.round(months / 12);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

/** "8 s", "1:05". */
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds} s`;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** The time now, refreshed every second while `live`. */
export function useNow(live: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [live]);
  return now;
}

/** A 0–100 health score as a short bar and the number. */
export function HealthMeter({ score }: { score: number }) {
  const tone = {
    good: "bg-success",
    fair: "bg-accent",
    weak: "bg-danger",
  }[healthBand(score)];
  return (
    <span className="flex items-center gap-2" title={`Health ${score} of 100`}>
      <span
        aria-hidden
        className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-ink/8 sm:block"
      >
        <span
          className={`block h-full rounded-full ${tone}`}
          style={{ width: `${score}%` }}
        />
      </span>
      <span className="w-7 text-right text-sm font-medium tabular-nums">
        {score}
        <span className="sr-only"> health</span>
      </span>
    </span>
  );
}

/** What a visitor misses on this repo, in words. */
export function missingParts(repo: RepoSummary) {
  return [
    { label: "No description", missing: !repo.description, fixable: true },
    { label: "No topics", missing: repo.topics.length === 0, fixable: true },
    { label: "No README", missing: !repo.files.hasReadme, fixable: true },
    {
      label: "No license",
      missing: !repo.files.hasLicenseFile && !repo.license,
      fixable: false,
    },
  ].filter((part) => part.missing);
}

export function MissingTags({ repo }: { repo: RepoSummary }) {
  const parts = missingParts(repo);
  if (parts.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {parts.map((part) => (
        <span
          key={part.label}
          className={`inline-flex h-5 items-center rounded-md px-1.5 text-[11px] font-medium whitespace-nowrap ${
            part.fixable ? "bg-danger/8 text-danger" : "bg-ink/5 text-ink-muted"
          }`}
        >
          {part.label}
        </span>
      ))}
    </span>
  );
}

const STATUS: Record<ProposalStatus, { label: string; tone: string }> = {
  pending: {
    label: "Ready to review",
    tone: "bg-accent-soft text-accent-strong",
  },
  approved: { label: "Approved", tone: "bg-ink text-paper" },
  applied: { label: "Published", tone: "bg-success-soft text-success" },
  skipped: { label: "Skipped", tone: "bg-ink/5 text-ink-muted" },
  failed: { label: "Failed", tone: "bg-danger/10 text-danger" },
};

export function StatusBadge({ status }: { status: ProposalStatus }) {
  const { label, tone } = STATUS[status];
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${tone}`}
    >
      {label}
    </span>
  );
}

/** 1 … 4 5 6 … 12: the first, the last, and the pages around this one. */
export function pageItems(page: number, pages: number): (number | "gap")[] {
  const keep = new Set([0, pages - 1, page - 1, page, page + 1]);
  // Near either end, show a few more instead of a gap of one.
  if (page <= 2) [1, 2, 3].forEach((n) => keep.add(n));
  if (page >= pages - 3)
    [pages - 4, pages - 3, pages - 2].forEach((n) => keep.add(n));
  const items: (number | "gap")[] = [];
  let last = -1;
  for (let n = 0; n < pages; n += 1) {
    if (!keep.has(n)) continue;
    if (n - last > 1) items.push("gap");
    items.push(n);
    last = n;
  }
  return items;
}
