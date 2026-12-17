import { CircleAlert, CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Refresh } from "@/components/admin/refresh";
import {
  AdminHeader,
  Facts,
  numberFormat,
  PageSkeleton,
  Panel,
} from "@/components/admin/ui";
import { formatBytes } from "@/lib/core/admin-metrics";
import { formatMs, SLO_WINDOW_DAYS } from "@/lib/core/slo";
import { requireAdmin } from "@/lib/server/admin/auth";
import { serviceLevels, systemHealth } from "@/lib/server/admin/data";

export const metadata: Metadata = { title: "System" };

export default function AdminSystemPage() {
  return (
    <Suspense fallback={<PageSkeleton title="System" />}>
      <System />
    </Suspense>
  );
}

/** Supabase's free plan: 500 MB of database, 1 GB of files. */
const FREE_DATABASE = 500 * 1024 * 1024;
const FREE_STORAGE = 1024 * 1024 * 1024;

function Health({ ok, children }: { ok: boolean; children: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${ok ? "bg-success-soft text-success" : "bg-danger/10 text-danger"}`}
    >
      {ok ? (
        <CircleCheck aria-hidden className="size-3.5" />
      ) : (
        <CircleAlert aria-hidden className="size-3.5" />
      )}
      {children}
    </span>
  );
}

function Usage({ used, limit }: { used: number; limit: number }) {
  const share = Math.min(1, used / limit);
  return (
    <div className="mt-4">
      <div className="flex justify-between text-xs text-ink-muted">
        <span>{formatBytes(used)} used</span>
        <span>of {formatBytes(limit)} on Supabase Free</span>
      </div>
      <div
        aria-hidden
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/8"
      >
        <div
          className={`h-full rounded-full ${share > 0.8 ? "bg-danger" : "bg-accent"}`}
          style={{ width: `${Math.max(1, Math.round(share * 100))}%` }}
        />
      </div>
    </div>
  );
}

async function System() {
  await requireAdmin();
  const [health, levels] = await Promise.all([systemHealth(), serviceLevels()]);
  const now = new Date();
  const at = now.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const problems = health.config.filter((item) => !item.ok).length;

  return (
    <div className="space-y-6">
      <AdminHeader
        title="System"
        description={
          !health.database.ok || !health.auth.ok
            ? "Something needs attention."
            : problems
              ? `Running. ${problems} integration${problems === 1 ? " is" : "s are"} not set up.`
              : "Everything is running and set up."
        }
        actions={<Refresh at={at} />}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel
          title="Database"
          id="system-db"
          action={
            <Health ok={health.database.ok}>
              {health.database.ok ? `${health.database.ms} ms` : "Down"}
            </Health>
          }
        >
          {health.database.ok ? (
            <>
              <Facts
                items={[
                  {
                    label: "Postgres",
                    value: health.database.version.split(" ")[0],
                  },
                  { label: "Size", value: formatBytes(health.database.bytes) },
                ]}
              />
              <Usage used={health.database.bytes} limit={FREE_DATABASE} />
            </>
          ) : (
            <p className="text-sm text-danger">
              {"error" in health.database
                ? health.database.error
                : "Unreachable"}
            </p>
          )}
        </Panel>

        <Panel
          title="Sign-in service"
          id="system-auth"
          action={
            <Health ok={health.auth.ok}>
              {health.auth.ok ? `${health.auth.ms} ms` : "Down"}
            </Health>
          }
        >
          <Facts
            items={[
              { label: "Provider", value: "Supabase Auth" },
              {
                label: "Ways to sign in",
                value: health.auth.providers.length
                  ? health.auth.providers
                      .map(
                        (name) =>
                          ({
                            github: "GitHub",
                            google: "Google",
                            email: "Email link",
                          })[name] ?? name,
                      )
                      .join(", ")
                  : "Unknown",
              },
            ]}
          />
        </Panel>

        <Panel title="File storage" id="system-files">
          {health.counts ? (
            <>
              <Facts
                items={[
                  {
                    label: "Files",
                    value: numberFormat.format(health.counts.files),
                  },
                  {
                    label: "Size",
                    value: formatBytes(health.counts.fileBytes),
                  },
                ]}
              />
              <Usage used={health.counts.fileBytes} limit={FREE_STORAGE} />
            </>
          ) : (
            <p className="text-sm text-ink-muted">
              Unknown while the database is down.
            </p>
          )}
        </Panel>
      </div>

      <Panel
        title={`Service levels · last ${SLO_WINDOW_DAYS} days`}
        id="system-slo"
        action={
          levels ? (
            <Health ok={levels.every((item) => item.status !== "missing")}>
              {levels.every((item) => item.status === "no data")
                ? "No requests yet"
                : levels.some((item) => item.status === "missing")
                  ? `${levels.filter((item) => item.status === "missing").length} missed`
                  : "All met"}
            </Health>
          ) : undefined
        }
      >
        {levels ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <caption className="sr-only">
                Each objective against the last {SLO_WINDOW_DAYS} days
              </caption>
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-muted">
                  <th scope="col" className="py-2 pr-4 font-normal">
                    Objective
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-normal">
                    Requests
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-normal">
                    p50
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-normal">
                    p95 / target
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-normal">
                    Success / target
                  </th>
                  <th scope="col" className="py-2 text-right font-normal">
                    Error budget left
                  </th>
                </tr>
              </thead>
              <tbody>
                {levels.map((item) => (
                  <tr
                    key={item.slo.route}
                    className="border-b border-line last:border-0"
                  >
                    <th scope="row" className="py-3 pr-4 text-left font-normal">
                      <span className="block font-medium">
                        {item.slo.label}
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {item.slo.description}
                      </span>
                    </th>
                    <td className="py-3 pr-4 text-right tabular-nums">
                      {numberFormat.format(item.requests)}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums">
                      {formatMs(item.p50)}
                    </td>
                    <td
                      className={`py-3 pr-4 text-right tabular-nums ${item.meetsLatency === false ? "font-medium text-danger" : ""}`}
                    >
                      {formatMs(item.p95)}
                      <span className="text-ink-muted">
                        {" "}
                        / {formatMs(item.slo.p95Ms)}
                      </span>
                    </td>
                    <td
                      className={`py-3 pr-4 text-right tabular-nums ${item.meetsSuccess === false ? "font-medium text-danger" : ""}`}
                    >
                      {item.successRate === null
                        ? "–"
                        : `${item.successRate.toFixed(1)}%`}
                      <span className="text-ink-muted">
                        {" "}
                        / {item.slo.successTarget}%
                      </span>
                    </td>
                    <td className="py-3 text-right tabular-nums">
                      {item.budgetLeft === null
                        ? "–"
                        : `${Math.round(item.budgetLeft)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-ink-muted">
              Timed on the server after each answer is sent; only server or AI
              failures count against success. Errors themselves are tracked in
              PostHog.
            </p>
          </div>
        ) : (
          <p className="text-sm text-ink-muted">
            The timings table is not ready: apply the request_metrics migration
            (npm run db:deploy).
          </p>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel
          title="Integrations"
          id="system-config"
          className="lg:col-span-2"
        >
          <ul className="divide-y divide-line">
            {health.config.map((item) => (
              <li
                key={item.label}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  {item.ok ? (
                    <CircleCheck aria-hidden className="size-4 text-success" />
                  ) : (
                    <CircleAlert aria-hidden className="size-4 text-accent" />
                  )}
                  {item.label}
                  <span className="sr-only">
                    {item.ok ? "(set up)" : "(not set up)"}
                  </span>
                </span>
                <span className="text-sm text-ink-muted">{item.detail}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-4">
          <Panel title="Records" id="system-counts">
            {health.counts ? (
              <Facts
                items={[
                  {
                    label: "Students",
                    value: numberFormat.format(health.counts.users),
                  },
                  {
                    label: "Profiles",
                    value: numberFormat.format(health.counts.profiles),
                  },
                  {
                    label: "Applications",
                    value: numberFormat.format(health.counts.applications),
                  },
                  {
                    label: "Repositories",
                    value: numberFormat.format(health.counts.repos),
                  },
                  {
                    label: "GitHub proposals",
                    value: numberFormat.format(health.counts.githubChanges),
                  },
                  {
                    label: "Score changes",
                    value: numberFormat.format(health.counts.evaluations),
                  },
                  {
                    label: "Admin sign-ins",
                    value: numberFormat.format(health.counts.adminEvents),
                  },
                ]}
              />
            ) : (
              <p className="text-sm text-ink-muted">
                Unknown while the database is down.
              </p>
            )}
          </Panel>
          <Panel title="Deployment" id="system-runtime">
            <Facts
              items={[
                { label: "Environment", value: health.runtime.environment },
                { label: "Region", value: health.runtime.region },
                { label: "Version", value: health.runtime.commit ?? "Local" },
                { label: "Node", value: health.runtime.node },
                { label: "Address", value: health.runtime.appUrl ?? "—" },
              ]}
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
