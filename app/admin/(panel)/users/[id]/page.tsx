import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyButton } from "@/components/app/copy-button";
import {
  Empty,
  Facts,
  PageSkeleton,
  Panel,
  Person,
  shortDate,
} from "@/components/admin/ui";
import { formatBytes, relativeTime } from "@/lib/core/admin-metrics";
import { cleanTitle } from "@/lib/core/applications";
import { requireAdmin } from "@/lib/server/admin/auth";
import { userDetail } from "@/lib/server/admin/data";
import { LINKEDIN_FIELDS } from "@/lib/state/catalog";

export const metadata: Metadata = { title: "Student" };

export default function AdminUserPage({
  params,
}: PageProps<"/admin/users/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton title="Student" />}>
      <Student params={params} />
    </Suspense>
  );
}

const STATUS: Record<string, { label: string; dot: string }> = {
  saved: { label: "Saved", dot: "bg-ink/30" },
  applied: { label: "Applied", dot: "bg-ink" },
  interview: { label: "Interview", dot: "bg-accent" },
  offer: { label: "Offer", dot: "bg-success" },
  rejected: { label: "Rejected", dot: "bg-danger" },
};

const LEVEL: Record<string, string> = {
  student: "Final-year student",
  graduate: "Graduate",
  junior: "Junior",
};

/** The readiness score over time, as a small line with its last value. */
function ScoreLine({
  history,
}: {
  history: { totalScore: number; createdAt: Date }[];
}) {
  if (history.length < 2) return null;
  const width = 320;
  const height = 72;
  const first = history[0].createdAt.getTime();
  const span = Math.max(
    1,
    history[history.length - 1].createdAt.getTime() - first,
  );
  const x = (at: Date) => ((at.getTime() - first) / span) * (width - 12);
  const y = (score: number) => 6 + (1 - score / 100) * (height - 12);
  const line = history
    .map((point, index) =>
      index === 0
        ? `M${x(point.createdAt)},${y(point.totalScore)}`
        : `H${x(point.createdAt)} V${y(point.totalScore)}`,
    )
    .join(" ");
  const last = history[history.length - 1];
  return (
    <figure className="mt-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        aria-hidden
      >
        <line
          x1={0}
          x2={width}
          y1={y(50)}
          y2={y(50)}
          stroke="var(--color-line)"
        />
        <path
          d={line}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
        <circle
          cx={x(last.createdAt)}
          cy={y(last.totalScore)}
          r={4}
          fill="var(--color-accent)"
          stroke="var(--color-surface)"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <figcaption className="mt-1 flex justify-between text-xs text-ink-muted">
        <span>{shortDate(history[0].createdAt)}</span>
        <span>{shortDate(last.createdAt)}</span>
      </figcaption>
      <table className="sr-only">
        <caption>Readiness score at each change</caption>
        <tbody>
          {history.map((point) => (
            <tr key={point.createdAt.toISOString()}>
              <td>{point.createdAt.toLocaleString("en-GB")}</td>
              <td>{point.totalScore}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

async function Student({
  params,
}: {
  params: PageProps<"/admin/users/[id]">["params"];
}) {
  await requireAdmin();
  const { id } = await params;
  const user = await userDetail(id);
  if (!user) notFound();
  const now = new Date();
  const latest = user.history.at(-1)?.totalScore ?? null;
  const profile = user.profile;
  const links = (profile?.links ?? {}) as Record<string, string | undefined>;
  const counts = profile?._count;
  const stripeTest = !process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_");
  const byStatus = Object.entries(STATUS).map(([status, info]) => ({
    ...info,
    count: user.jobs.filter((job) => job.status === status).length,
  }));
  const linkedinDone = user.linkedinStudio?.doneFields.length ?? 0;

  return (
    <div className="space-y-6">
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" />
        All users
      </Link>

      <header className="flex flex-wrap items-center justify-between gap-4">
        <Person
          name={user.name}
          email={user.email}
          avatarUrl={user.avatarUrl}
          size="large"
        />
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-sm font-medium ${user.plan === "free" ? "bg-ink/5 text-ink-muted" : "bg-ink text-paper"}`}
          >
            {user.plan === "free" ? "Free plan" : "Pro plan"}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-sm font-medium ${user.onboardingDone ? "bg-success-soft text-success" : "bg-accent-soft text-accent-strong"}`}
          >
            {user.onboardingDone ? "Onboarded" : "Onboarding not finished"}
          </span>
          <CopyButton text={user.email} label="Copy email" size="small" />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Readiness" id="detail-readiness">
          <p className="text-[2.5rem] leading-none font-medium tracking-tight">
            {latest ?? "—"}
            {latest !== null ? (
              <span className="ml-1 text-lg text-ink-muted">/100</span>
            ) : null}
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            {user.history.length > 1
              ? `${user.history.length} changes recorded`
              : latest === null
                ? "No score yet"
                : "One score so far"}
          </p>
          <ScoreLine history={user.history} />
        </Panel>

        <Panel title="Account" id="detail-account" className="lg:col-span-2">
          <Facts
            items={[
              { label: "Joined", value: shortDate(user.createdAt, true) },
              {
                label: "Last active",
                value: relativeTime(user.lastSeenAt, now),
              },
              { label: "Region", value: user.nonEu ? "Outside the EU" : "EU" },
              {
                label: "AI for drafts",
                value: user.aiChoice
                  ? `Own ${user.aiChoice} key`
                  : "Launchpad's free AI",
              },
              {
                label: "Own AI keys",
                value: user.aiKeys.length
                  ? user.aiKeys.map((key) => key.vendor).join(", ")
                  : "None",
              },
              {
                label: "Account id",
                value: <code className="font-mono text-xs">{user.id}</code>,
              },
            ]}
          />
        </Panel>

        <Panel title="Profile" id="detail-profile" className="lg:col-span-2">
          {profile ? (
            <>
              <Facts
                items={[
                  { label: "Target role", value: profile.targetRole || "—" },
                  {
                    label: "Level",
                    value:
                      LEVEL[profile.experienceLevel] ?? profile.experienceLevel,
                  },
                  { label: "Headline", value: profile.headline || "—" },
                  { label: "Location", value: profile.location || "—" },
                  { label: "LinkedIn", value: links.linkedin || "—" },
                  { label: "GitHub link", value: links.github || "—" },
                ]}
              />
              <ul className="mt-5 flex flex-wrap gap-2 text-sm">
                {(
                  [
                    ["experiences", "experience"],
                    ["projects", "project"],
                    ["educations", "education"],
                    ["skills", "skill"],
                    ["certifications", "certification"],
                    ["languages", "language"],
                  ] as const
                ).map(([key, word]) => {
                  const count = counts?.[key] ?? 0;
                  return (
                    <li
                      key={key}
                      className={`rounded-full px-3 py-1 ${count ? "bg-ink/5" : "bg-ink/[0.025] text-ink-muted"}`}
                    >
                      {count} {count === 1 ? word : `${word}s`}
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <Empty>No profile yet.</Empty>
          )}
        </Panel>

        <Panel title="Billing" id="detail-billing">
          <Facts
            items={[
              { label: "Plan", value: user.plan === "free" ? "Free" : "Pro" },
              {
                label: "Subscription",
                value: user.subscriptionStatus?.replace("_", " ") ?? "None",
              },
              {
                label: user.cancelAtPeriodEnd ? "Ends on" : "Renews on",
                value: shortDate(user.currentPeriodEnd, true),
              },
              {
                label: "Stripe",
                value: user.stripeCustomerId ? (
                  <a
                    href={`https://dashboard.stripe.com/${stripeTest ? "test/" : ""}customers/${user.stripeCustomerId}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 text-accent-strong underline underline-offset-2"
                  >
                    Customer <ExternalLink aria-hidden className="size-3" />
                  </a>
                ) : (
                  "No customer"
                ),
              },
            ]}
          />
        </Panel>

        <Panel title="Applications" id="detail-jobs" className="lg:col-span-2">
          <dl className="mb-4 grid grid-cols-5 gap-2">
            {byStatus.map((stage) => (
              <div key={stage.label}>
                <dt className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <span
                    aria-hidden
                    className={`size-1.5 rounded-full ${stage.dot}`}
                  />
                  {stage.label}
                </dt>
                <dd className="text-lg font-medium">{stage.count}</dd>
              </div>
            ))}
          </dl>
          {user.jobs.length === 0 ? (
            <Empty>No applications yet.</Empty>
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {user.jobs.map((job) => (
                <li
                  key={job.id}
                  className="flex items-center gap-3 py-2.5 text-sm"
                >
                  <span
                    aria-hidden
                    className={`size-2 shrink-0 rounded-full ${STATUS[job.status]?.dot ?? "bg-ink/30"}`}
                  />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">
                      {cleanTitle(job.title) || "Untitled role"}
                    </span>
                    {job.company ? (
                      <span className="text-ink-muted"> · {job.company}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs text-ink-muted">
                    {STATUS[job.status]?.label} ·{" "}
                    {relativeTime(job.updatedAt, now)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel title="GitHub" id="detail-github">
            {user.githubConnection ? (
              <Facts
                items={[
                  {
                    label: "Account",
                    value: (
                      <a
                        href={`https://github.com/${user.githubConnection.username}`}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 text-accent-strong underline underline-offset-2"
                      >
                        @{user.githubConnection.username}
                        <ExternalLink aria-hidden className="size-3" />
                      </a>
                    ),
                  },
                  {
                    label: "Connected",
                    value: shortDate(user.githubConnection.createdAt, true),
                  },
                  { label: "Repositories", value: user.repos.count },
                  {
                    label: "Average health",
                    value: user.repos.averageHealth ?? "—",
                  },
                  {
                    label: "Last check",
                    value: relativeTime(user.repos.lastScan, now),
                  },
                  {
                    label: "Proposals",
                    value: `${user.changes.applied ?? 0} applied, ${user.changes.pending ?? 0} waiting`,
                  },
                ]}
              />
            ) : (
              <Empty>Not connected.</Empty>
            )}
          </Panel>
          <Panel title="Website, LinkedIn and documents" id="detail-more">
            <Facts
              items={[
                {
                  label: "Website",
                  value:
                    user.website?.published && user.website.slug ? (
                      <a
                        href={`/portfolio/${user.website.slug}`}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 text-accent-strong underline underline-offset-2"
                      >
                        Published{" "}
                        <ExternalLink aria-hidden className="size-3" />
                      </a>
                    ) : (
                      "Draft"
                    ),
                },
                {
                  label: "Template",
                  value: user.website?.template
                    ? user.website.template[0].toUpperCase() +
                      user.website.template.slice(1)
                    : "—",
                },
                {
                  label: "LinkedIn fields done",
                  value: `${linkedinDone} of ${LINKEDIN_FIELDS.length}`,
                },
                {
                  label: "Documents",
                  value: user.files.count
                    ? `${user.files.count} · ${formatBytes(user.files.bytes)}`
                    : "None",
                },
              ]}
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
