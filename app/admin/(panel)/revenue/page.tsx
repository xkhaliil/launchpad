import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { btn } from "@/components/app/ui";
import {
  AdminHeader,
  Empty,
  money,
  numberFormat,
  PageSkeleton,
  panel,
  Person,
  shortDate,
  Stat,
} from "@/components/admin/ui";
import { percent } from "@/lib/core/admin-metrics";
import { PRO_PRICE } from "@/lib/core/plans";
import { requireAdmin } from "@/lib/server/admin/auth";
import { revenue } from "@/lib/server/admin/data";

export const metadata: Metadata = { title: "Revenue" };

export default function AdminRevenuePage() {
  return (
    <Suspense fallback={<PageSkeleton title="Revenue" />}>
      <Revenue />
    </Suspense>
  );
}

const STATUS: Record<string, { label: string; tone: string }> = {
  active: { label: "Active", tone: "bg-success-soft text-success" },
  trialing: { label: "Trial", tone: "bg-success-soft text-success" },
  past_due: { label: "Payment late", tone: "bg-danger/10 text-danger" },
  unpaid: { label: "Unpaid", tone: "bg-danger/10 text-danger" },
  incomplete: {
    label: "Incomplete",
    tone: "bg-accent-soft text-accent-strong",
  },
  canceled: { label: "Ended", tone: "bg-ink/5 text-ink-muted" },
};

async function Revenue() {
  await requireAdmin();
  const data = await revenue();
  const live = process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_") ?? false;
  const stripe = `https://dashboard.stripe.com/${live ? "" : "test/"}`;

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Revenue"
        description={`Pro is ${PRO_PRICE.label}. Figures come from Stripe, copied on every webhook${live ? "" : " (test mode: no real payments)"}.`}
        actions={
          <a
            href={`${stripe}subscriptions`}
            target="_blank"
            rel="noreferrer noopener"
            className={btn.secondary}
          >
            Open Stripe <ExternalLink aria-hidden className="size-4" />
          </a>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Monthly recurring revenue"
          value={money(data.mrrCents)}
          detail={`${money(data.mrrCents * 12)} a year at this rate`}
        />
        <Stat
          label="Paying students"
          value={numberFormat.format(data.paying)}
          detail={`${percent(data.paying, data.users)}% of ${numberFormat.format(data.users)} students`}
        />
        <Stat
          label="Cancelling"
          value={numberFormat.format(data.cancelling)}
          detail="Paid until the period ends"
        />
        <Stat
          label="Payment problems"
          value={numberFormat.format(data.pastDue)}
          detail={`${data.ended} subscription${data.ended === 1 ? "" : "s"} ended`}
        />
      </div>

      {data.customers.length === 0 ? (
        <Empty>No one has subscribed yet.</Empty>
      ) : (
        <div className={`${panel} overflow-x-auto`}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <caption className="sr-only">Customers</caption>
            <thead>
              <tr className="border-b border-line text-xs text-ink-muted">
                <th scope="col" className="px-5 py-3 font-medium">
                  Student
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Renews or ends
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Customer since
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  <span className="sr-only">Stripe</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.customers.map((row) => {
                const status = STATUS[row.subscriptionStatus ?? ""] ?? {
                  label: row.subscriptionStatus ?? "No subscription",
                  tone: "bg-ink/5 text-ink-muted",
                };
                return (
                  <tr key={row.id}>
                    <td className="max-w-80 px-5 py-3">
                      <Person
                        name={row.name}
                        email={row.email}
                        avatarUrl={row.avatarUrl}
                        href={`/admin/users/${row.id}`}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${status.tone}`}
                      >
                        {status.label}
                      </span>
                      {row.cancelAtPeriodEnd ? (
                        <span className="ml-2 text-xs text-accent-strong">
                          Cancelling
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {shortDate(row.currentPeriodEnd, true)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {shortDate(row.createdAt, true)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {row.stripeCustomerId ? (
                        <a
                          href={`${stripe}customers/${row.stripeCustomerId}`}
                          target="_blank"
                          rel="noreferrer noopener"
                          aria-label={`${row.name} in Stripe`}
                          className="inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink"
                        >
                          Stripe{" "}
                          <ExternalLink aria-hidden className="size-3.5" />
                        </a>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
