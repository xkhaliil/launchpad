import { TrendingDown, TrendingUp } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "@/components/avatar";

/*
 * The admin panel's building blocks (app/admin). Same tokens as the app;
 * server components unless they need the browser.
 */

export const panel = "rounded-2xl bg-surface ring-1 ring-line";

export const numberFormat = new Intl.NumberFormat("en-GB");

export function money(cents: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function shortDate(date: Date | null, withYear = false): string {
  if (!date) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

export function AdminHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-3xl leading-tight font-medium tracking-tight">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-ink-muted">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
  id,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      aria-labelledby={title && id ? id : undefined}
      className={`${panel} p-5 sm:p-6 ${className}`}
    >
      {title ? (
        <div className="mb-4 flex min-h-8 items-center justify-between gap-3">
          <h2 id={id} className="text-[15px] font-medium">
            {title}
          </h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** A number with its label, what it means, and its change. */
export function Stat({
  label,
  value,
  detail,
  delta,
  href,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  /** The change in percent against the period before. */
  delta?: number | null;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-2 text-[1.625rem] leading-none font-medium tracking-tight sm:text-[2rem]">
        {value}
      </p>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted sm:text-sm">
        {delta !== undefined && delta !== null && delta !== 0 ? (
          <span
            className={`inline-flex items-center gap-1 font-medium ${delta > 0 ? "text-success" : "text-danger"}`}
          >
            {delta > 0 ? (
              <TrendingUp aria-hidden className="size-3.5" />
            ) : (
              <TrendingDown aria-hidden className="size-3.5" />
            )}
            {delta > 0 ? "+" : "−"}
            {Math.abs(delta)}%
          </span>
        ) : null}
        {detail}
      </p>
    </>
  );
  return href ? (
    <Link
      href={href}
      className={`${panel} block p-4 transition-shadow hover:ring-ink/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:p-5`}
    >
      {body}
    </Link>
  ) : (
    <div className={`${panel} p-4 sm:p-5`}>{body}</div>
  );
}

/** A student: picture or initials, name and email. */
export function Person({
  name,
  email,
  avatarUrl,
  href,
  size = "default",
}: {
  name: string;
  email: string;
  avatarUrl: string | null;
  href?: string;
  size?: "default" | "large";
}) {
  const large = size === "large";
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar
        name={name}
        src={avatarUrl}
        pixels={large ? 56 : 32}
        className={large ? "size-14 text-base" : "size-8 text-[11px]"}
      />
      <span className="min-w-0">
        {href ? (
          <Link
            href={href}
            className="block truncate font-medium hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {name}
          </Link>
        ) : (
          <span
            className={`block truncate font-medium ${large ? "text-2xl tracking-tight" : ""}`}
          >
            {name}
          </span>
        )}
        <span className="block truncate text-sm text-ink-muted">{email}</span>
      </span>
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl bg-ink/3 px-4 py-6 text-center text-sm text-ink-muted">
      {children}
    </p>
  );
}

/** A labelled list of facts, two columns on wide screens. */
export function Facts({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs text-ink-muted">{item.label}</dt>
          <dd className="mt-0.5 truncate text-sm">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A labelled share of a whole, as a thin bar. */
export function Meter({
  label,
  count,
  total,
  detail,
}: {
  label: string;
  count: number;
  total: number;
  detail?: string;
}) {
  const share = total > 0 ? count / total : 0;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5">
      <span className="truncate text-sm">{label}</span>
      <span className="text-sm">
        {numberFormat.format(count)}
        <span className="ml-1.5 text-ink-muted">
          {detail ?? `${Math.round(share * 100)}%`}
        </span>
      </span>
      <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-ink/8">
        <span
          className="block h-full rounded-full bg-accent"
          style={{ width: `${Math.round(share * 100)}%` }}
        />
      </span>
    </li>
  );
}

/** Shown while a page's data loads. */
export function PageSkeleton({ title }: { title: string }) {
  return (
    <div aria-busy="true" aria-label={`Loading ${title}`} className="space-y-6">
      <h1 className="text-3xl leading-tight font-medium tracking-tight">
        {title}
      </h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-2xl bg-ink/5"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-ink/5" />
    </div>
  );
}
