import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ACTIVITY_KINDS, ActivityList } from "@/components/admin/activity-list";
import { Refresh } from "@/components/admin/refresh";
import {
  AdminHeader,
  Empty,
  PageSkeleton,
  Panel,
  panel,
} from "@/components/admin/ui";
import { describeBrowser, relativeTime } from "@/lib/core/admin-metrics";
import { requireAdmin } from "@/lib/server/admin/auth";
import {
  type ActivityKind,
  adminEvents,
  recentActivity,
} from "@/lib/server/admin/data";

export const metadata: Metadata = { title: "Activity" };

export default function AdminActivityPage({
  searchParams,
}: PageProps<"/admin/activity">) {
  return (
    <Suspense fallback={<PageSkeleton title="Activity" />}>
      <ActivityPage searchParams={searchParams} />
    </Suspense>
  );
}

const RESULT: Record<string, { label: string; tone: string }> = {
  login_ok: { label: "Signed in", tone: "bg-success-soft text-success" },
  login_failed: { label: "Wrong password", tone: "bg-danger/10 text-danger" },
  login_locked: {
    label: "Blocked: too many tries",
    tone: "bg-danger/10 text-danger",
  },
  logout: { label: "Logged out", tone: "bg-ink/5 text-ink-muted" },
};

async function ActivityPage({
  searchParams,
}: {
  searchParams: PageProps<"/admin/activity">["searchParams"];
}) {
  await requireAdmin();
  const raw = (await searchParams).kind;
  const kind = ACTIVITY_KINDS.find((item) => item.id === raw)?.id as
    ActivityKind | undefined;
  const now = new Date();
  const [items, events] = await Promise.all([
    recentActivity(100, kind),
    adminEvents(50),
  ]);
  const at = now.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const failedToday = events.filter(
    (event) =>
      event.kind !== "login_ok" &&
      event.kind !== "logout" &&
      now.getTime() - event.createdAt.getTime() < 86_400_000,
  ).length;

  const tab = (id: string | undefined, label: string) => {
    const active = id === kind;
    return (
      <Link
        key={label}
        href={id ? `/admin/activity?kind=${id}` : "/admin/activity"}
        aria-current={active ? "page" : undefined}
        className={`inline-flex min-h-8 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
          active
            ? "bg-ink text-paper"
            : "bg-ink/5 text-ink-muted hover:text-ink"
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Activity"
        description="What students do in Launchpad, and every sign-in to this panel."
        actions={<Refresh at={at} />}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel
          title="Student activity"
          id="activity-feed"
          className="xl:col-span-3"
        >
          <nav
            aria-label="Kind of activity"
            className="-mt-1 mb-3 flex [scrollbar-width:none] gap-1.5 overflow-x-auto pb-1"
          >
            {tab(undefined, "All")}
            {ACTIVITY_KINDS.map((item) => tab(item.id, item.label))}
          </nav>
          <ActivityList items={items} now={now} />
        </Panel>

        <section
          aria-labelledby="admin-log"
          className={`${panel} p-5 sm:p-6 xl:col-span-2`}
        >
          <div className="mb-1 flex items-center justify-between gap-3">
            <h2 id="admin-log" className="text-[15px] font-medium">
              Admin sign-ins
            </h2>
            {failedToday > 0 ? (
              <span className="rounded-full bg-danger/10 px-2.5 py-0.5 text-xs font-medium text-danger">
                {failedToday} refused today
              </span>
            ) : null}
          </div>
          <p className="mb-4 text-sm text-ink-muted">
            Addresses are kept as a code, not as they are.
          </p>
          {events.length === 0 ? (
            <Empty>No sign-ins yet.</Empty>
          ) : (
            <ol className="divide-y divide-line">
              {events.map((event) => {
                const result = RESULT[event.kind];
                return (
                  <li key={event.id} className="py-3 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${result.tone}`}
                      >
                        {result.label}
                      </span>
                      <time
                        dateTime={event.createdAt.toISOString()}
                        title={event.createdAt.toLocaleString("en-GB")}
                        className="text-xs text-ink-muted"
                      >
                        {relativeTime(event.createdAt, now)}
                      </time>
                    </div>
                    <p className="mt-1.5 truncate text-ink-muted">
                      {event.email || "No email"} ·{" "}
                      {describeBrowser(event.userAgent)} · from{" "}
                      <code className="font-mono text-xs">
                        {event.ipHash.slice(0, 8) || "unknown"}
                      </code>
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
