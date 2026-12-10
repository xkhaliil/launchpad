import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActivityList } from "@/components/admin/activity-list";
import { Refresh } from "@/components/admin/refresh";
import { SignupsChart } from "@/components/admin/signups-chart";
import {
  AdminHeader,
  Meter,
  money,
  numberFormat,
  PageSkeleton,
  Panel,
  Stat,
} from "@/components/admin/ui";
import { change, percent } from "@/lib/core/admin-metrics";
import { requireAdmin } from "@/lib/server/admin/auth";
import {
  overview,
  type Range,
  RANGES,
  recentActivity,
  toRange,
} from "@/lib/server/admin/data";

export const metadata: Metadata = { title: "Overview" };

export default function AdminOverviewPage({
  searchParams,
}: PageProps<"/admin">) {
  return (
    <Suspense fallback={<PageSkeleton title="Overview" />}>
      <Overview searchParams={searchParams} />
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

function RangePicker({ range }: { range: Range }) {
  return (
    <nav aria-label="Period" className="inline-flex rounded-full bg-ink/5 p-1">
      {RANGES.map((days) => (
        <Link
          key={days}
          href={`/admin?range=${days}`}
          aria-current={days === range ? "page" : undefined}
          className={`min-h-7 rounded-full px-3 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
            days === range
              ? "bg-surface text-ink shadow-sm ring-1 ring-line"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          {days} days
        </Link>
      ))}
    </nav>
  );
}

async function Overview({
  searchParams,
}: {
  searchParams: PageProps<"/admin">["searchParams"];
}) {
  await requireAdmin();
  const range = toRange((await searchParams).range);
  const now = new Date();
  const [data, activity] = await Promise.all([
    overview(range, now),
    recentActivity(10),
  ]);
  const at = now.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const inRange = data.signups.reduce((sum, day) => sum + day.count, 0);
  const busiest = data.signups.reduce(
    (best, day) => (day.count > best.count ? day : best),
    data.signups[0],
  );

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Overview"
        description="How Launchpad is doing, straight from the database."
        actions={
          <>
            <RangePicker range={range} />
            <Refresh at={at} />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        <Stat
          label="Students"
          value={numberFormat.format(data.users)}
          delta={change(data.newUsers, data.newUsersBefore)}
          detail={`${numberFormat.format(data.newUsers)} new in ${range} days`}
          href="/admin/users"
        />
        <Stat
          label="Active this week"
          value={numberFormat.format(data.activeWeek)}
          detail={`${numberFormat.format(data.activeRange)} in the last ${range} days`}
          href="/admin/users?sort=active"
        />
        <Stat
          label="Finished onboarding"
          value={`${percent(data.onboarded, data.users)}%`}
          detail={`${numberFormat.format(data.onboarded)} of ${numberFormat.format(data.users)}`}
          href="/admin/users?filter=not-onboarded"
        />
        <Stat
          label="Monthly revenue"
          value={money(data.mrrCents)}
          detail={`${data.paying} paying${data.cancelling ? `, ${data.cancelling} cancelling` : ""}`}
          href="/admin/revenue"
        />
        <Stat
          label="Applications tracked"
          value={numberFormat.format(data.applications)}
          detail={`${numberFormat.format(data.newApplications)} added in ${range} days`}
          href="/admin/activity?kind=application"
        />
        <Stat
          label="Websites published"
          value={numberFormat.format(data.published)}
          detail={`${percent(data.published, data.users)}% of students`}
          href="/admin/users?filter=published"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel
          title={`New students · ${numberFormat.format(inRange)} in ${range} days`}
          id="signups-title"
          className="xl:col-span-2"
        >
          <SignupsChart days={data.signups} />
          <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-5">
            <div>
              <dt className="text-xs text-ink-muted">Total</dt>
              <dd className="mt-0.5 text-lg font-medium">
                {numberFormat.format(inRange)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Per day</dt>
              <dd className="mt-0.5 text-lg font-medium">
                {inRange > 0 && inRange / range < 0.1
                  ? "<0.1"
                  : (inRange / range).toLocaleString("en-GB", {
                      maximumFractionDigits: 1,
                    })}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Busiest day</dt>
              <dd className="mt-0.5 truncate text-lg font-medium">
                {busiest.count > 0
                  ? `${new Date(`${busiest.day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })} · ${busiest.count}`
                  : "—"}
              </dd>
            </div>
          </dl>
        </Panel>
        <Panel title="Activation" id="funnel-title">
          <p className="-mt-2 mb-4 text-sm text-ink-muted">
            How far students get, out of everyone who signed up.
          </p>
          <ol className="space-y-3.5">
            {data.funnel.map((step) => (
              <Meter
                key={step.label}
                label={step.label}
                count={step.count}
                total={data.users}
              />
            ))}
          </ol>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel
          title="Latest activity"
          id="activity-title"
          className="xl:col-span-2"
          action={
            <Link
              href="/admin/activity"
              className="group inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink"
            >
              Everything
              <ArrowRight
                aria-hidden
                className="size-3.5 transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          }
        >
          <ActivityList items={activity} now={now} />
        </Panel>

        <div className="space-y-4">
          <Panel title="Applications by stage" id="pipeline-title">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              {data.pipeline.map((stage) => (
                <div key={stage.status}>
                  <dt className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <span
                      aria-hidden
                      className={`size-1.5 rounded-full ${STATUS[stage.status].dot}`}
                    />
                    {STATUS[stage.status].label}
                  </dt>
                  <dd className="mt-0.5 text-xl font-medium">
                    {numberFormat.format(stage.count)}
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel title="Readiness scores" id="readiness-title">
            <p className="-mt-2 mb-4 text-sm text-ink-muted">
              {data.readiness.average === null
                ? "No scores yet."
                : `Average ${data.readiness.average}/100 across ${data.readiness.scored} ${data.readiness.scored === 1 ? "student" : "students"}.`}
            </p>
            <ol className="space-y-3">
              {data.readiness.buckets.map((bucket) => (
                <Meter
                  key={bucket.label}
                  label={bucket.label}
                  count={bucket.count}
                  total={data.readiness.scored}
                />
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </div>
  );
}
