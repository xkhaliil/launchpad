"use client";

import {
  Activity,
  CreditCard,
  FlaskConical,
  LayoutDashboard,
  type LucideIcon,
  Server,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { APP_NAME } from "@/lib/site";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/revenue", label: "Revenue", icon: CreditCard },
  { href: "/admin/activity", label: "Activity", icon: Activity },
  { href: "/admin/experiments", label: "Experiments", icon: FlaskConical },
  { href: "/admin/system", label: "System", icon: Server },
];

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function isActive(pathname: string, href: string) {
  return href === "/admin"
    ? pathname === "/admin"
    : pathname === href || pathname.startsWith(`${href}/`);
}

type Variant = "side" | "top";

/** The links, the current page marked. */
function Links({ variant, pathname }: { variant: Variant; pathname: string }) {
  return (
    <ul className={variant === "side" ? "space-y-1" : "flex gap-1"}>
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={
                variant === "side"
                  ? `flex min-h-10 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors ${focus} ${
                      active
                        ? "bg-paper/12 font-medium text-paper"
                        : "text-paper/65 hover:bg-paper/6 hover:text-paper"
                    }`
                  : `flex min-h-9 items-center gap-2 rounded-full px-3.5 text-sm whitespace-nowrap ${focus} ${
                      active ? "bg-ink text-paper" : "text-ink-muted"
                    }`
              }
            >
              <item.icon
                aria-hidden
                strokeWidth={1.75}
                className={
                  variant === "side"
                    ? `size-4.5 ${active ? "text-accent-soft" : ""}`
                    : "size-4"
                }
              />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function CurrentLinks({ variant }: { variant: Variant }) {
  return <Links variant={variant} pathname={usePathname()} />;
}

/** The address is known only per request: the links show first, then the mark. */
function Nav({ variant }: { variant: Variant }) {
  return (
    <Suspense fallback={<Links variant={variant} pathname="" />}>
      <CurrentLinks variant={variant} />
    </Suspense>
  );
}

/**
 * The panel's frame: a dark sidebar on wide screens (so it is always clear
 * this is the admin side), a top bar with scrolling tabs on phones.
 * `account` is the signed-in admin and the log-out button.
 */
export function AdminFrame({
  account,
  children,
}: {
  account: ReactNode;
  children: ReactNode;
}) {
  const brand = (
    <Link
      href="/admin"
      className={`flex items-center gap-2 rounded-lg ${focus}`}
    >
      <span className="text-xl leading-none font-medium tracking-tight">
        {APP_NAME}
      </span>
      <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium tracking-wide text-surface uppercase">
        Admin
      </span>
    </Link>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-paper lg:flex-row">
      {/* Dark in both modes: it keeps its light-mode tokens. */}
      <aside
        data-theme="light"
        className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-ink text-paper lg:flex"
      >
        <div className="flex h-16 items-center px-5">{brand}</div>
        <nav aria-label="Admin" className="flex-1 px-3 py-2">
          <Nav variant="side" />
        </nav>
        <div className="flex items-center gap-1 border-t border-paper/10 p-3">
          <div className="min-w-0 flex-1">{account}</div>
          <ThemeToggle className="text-paper/70 hover:bg-paper/10 hover:text-paper" />
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-5">
          {brand}
          <div className="flex min-w-0 items-center gap-1">
            <ThemeToggle className="text-ink/70 hover:bg-ink/5 hover:text-ink" />
            {account}
          </div>
        </div>
        <nav
          aria-label="Admin"
          className="[scrollbar-width:none] overflow-x-auto px-3 pb-2"
        >
          <Nav variant="top" />
        </nav>
      </header>

      <main id="main" className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}
