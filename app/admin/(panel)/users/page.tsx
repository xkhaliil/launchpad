import { Check, ChevronLeft, ChevronRight, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { btn } from "@/components/app/ui";
import {
  AdminHeader,
  Empty,
  numberFormat,
  PageSkeleton,
  panel,
  Person,
  shortDate,
} from "@/components/admin/ui";
import { UserFilters } from "@/components/admin/user-filters";
import { relativeTime } from "@/lib/core/admin-metrics";
import { requireAdmin } from "@/lib/server/admin/auth";
import {
  displayName,
  listUsers,
  PER_PAGE,
  toUserQuery,
  USER_FILTERS,
  USER_SORTS,
  type UserQuery,
  type UserRow,
} from "@/lib/server/admin/data";

export const metadata: Metadata = { title: "Users" };

export default function AdminUsersPage({
  searchParams,
}: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<PageSkeleton title="Users" />}>
      <Users searchParams={searchParams} />
    </Suspense>
  );
}

function link(query: UserQuery, page: number) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.filter !== "all") params.set("filter", query.filter);
  if (query.sort !== "newest") params.set("sort", query.sort);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `?${search}` : "?";
}

function Plan({ row }: { row: UserRow }) {
  const paid = row.plan !== "free";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
        paid ? "bg-ink text-paper" : "bg-ink/5 text-ink-muted"
      }`}
    >
      {paid ? "Pro" : "Free"}
      {paid && row.subscriptionStatus && row.subscriptionStatus !== "active"
        ? ` · ${row.subscriptionStatus.replace("_", " ")}`
        : ""}
    </span>
  );
}

function Score({ value }: { value: number | null }) {
  if (value === null) return <span className="text-ink-muted">—</span>;
  return (
    <span className="flex items-center gap-2">
      <span className="w-7 text-right">{value}</span>
      <span
        aria-hidden
        className="h-1.5 w-14 overflow-hidden rounded-full bg-ink/8"
      >
        <span
          className={`block h-full rounded-full ${value >= 70 ? "bg-success" : "bg-accent"}`}
          style={{ width: `${value}%` }}
        />
      </span>
    </span>
  );
}

async function Users({
  searchParams,
}: {
  searchParams: PageProps<"/admin/users">["searchParams"];
}) {
  await requireAdmin();
  const query = toUserQuery(await searchParams);
  const now = new Date();
  const { total, rows } = await listUsers(query, now);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const first = total === 0 ? 0 : (query.page - 1) * PER_PAGE + 1;
  const last = Math.min(total, query.page * PER_PAGE);
  const exportHref = `/admin/users/export${link(query, 1).replace(/^\?$/, "")}`;

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Users"
        description={`${numberFormat.format(total)} ${total === 1 ? "student" : "students"}${query.q || query.filter !== "all" ? " match" : " in total"}.`}
        actions={
          <a href={exportHref} className={btn.secondary} download>
            <Download aria-hidden className="size-4" />
            Export CSV
          </a>
        }
      />

      <UserFilters filters={USER_FILTERS} sorts={USER_SORTS} />

      {rows.length === 0 ? (
        <Empty>
          No students match.{" "}
          <Link href="/admin/users" className="font-medium text-ink underline">
            Clear the filters
          </Link>
        </Empty>
      ) : (
        <div className={`${panel} overflow-x-auto`}>
          <table className="w-full min-w-[960px] text-left text-sm">
            <caption className="sr-only">
              Students {first} to {last} of {total}
            </caption>
            <thead>
              <tr className="border-b border-line text-xs text-ink-muted">
                <th scope="col" className="px-5 py-3 font-medium">
                  Student
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Plan
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Onboarded
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Readiness
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Applications
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  GitHub
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Website
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Joined
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Last active
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => {
                const name = displayName(row);
                return (
                  <tr
                    key={row.id}
                    className="relative transition-colors hover:bg-ink/[0.025] has-[a:focus-visible]:bg-ink/[0.04]"
                  >
                    <td className="max-w-72 px-5 py-3">
                      <Person
                        name={name}
                        email={row.email}
                        avatarUrl={row.avatarUrl}
                      />
                      {/* The whole row opens the student. */}
                      <Link
                        href={`/admin/users/${row.id}`}
                        aria-label={`Open ${name}`}
                        className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <Plan row={row} />
                    </td>
                    <td className="px-3 py-3">
                      {row.onboardingDone ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <Check
                            aria-hidden
                            className="size-4"
                            strokeWidth={2.25}
                          />
                          Yes
                        </span>
                      ) : (
                        <span className="text-ink-muted">Not yet</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <Score value={row.readiness} />
                    </td>
                    <td className="px-3 py-3 text-right">
                      {row._count.jobAds || (
                        <span className="text-ink-muted">0</span>
                      )}
                    </td>
                    <td className="max-w-36 truncate px-3 py-3">
                      {row.githubConnection ? (
                        `@${row.githubConnection.username}`
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {row.website?.published ? (
                        <span className="text-success">Published</span>
                      ) : (
                        <span className="text-ink-muted">Draft</span>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {shortDate(
                        row.createdAt,
                        row.createdAt.getFullYear() !== now.getFullYear(),
                      )}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-ink-muted">
                      {relativeTime(row.lastSeenAt, now)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {total > PER_PAGE ? (
        <nav
          aria-label="Pages"
          className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-muted"
        >
          <p>
            {first}–{last} of {numberFormat.format(total)}
          </p>
          <div className="flex items-center gap-2">
            {query.page > 1 ? (
              <Link
                href={link(query, query.page - 1)}
                className={btn.secondary}
              >
                <ChevronLeft aria-hidden className="size-4" /> Previous
              </Link>
            ) : null}
            <span>
              Page {query.page} of {pages}
            </span>
            {query.page < pages ? (
              <Link
                href={link(query, query.page + 1)}
                className={btn.secondary}
              >
                Next <ChevronRight aria-hidden className="size-4" />
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
