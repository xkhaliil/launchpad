import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLoginForm } from "@/components/admin/login-form";
import { adminConfig, SESSION_HOURS } from "@/lib/server/admin/session";
import { APP_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Admin sign-in",
  robots: { index: false, follow: false },
};

/** The admin panel's own sign-in, separate from students' accounts. */
export default function AdminLoginPage() {
  const ready = adminConfig() !== null;
  return (
    <main
      id="main"
      className="flex min-h-dvh flex-col items-center justify-center bg-paper px-5 py-12"
    >
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="flex items-center justify-center gap-2 text-xl leading-none font-medium tracking-tight"
        >
          {APP_NAME}
          <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium tracking-wide text-surface uppercase">
            Admin
          </span>
        </Link>
        <div className="mt-8 rounded-3xl border border-line bg-surface p-6 shadow-float sm:p-8">
          <h1 className="text-2xl font-medium tracking-tight">Sign in</h1>
          <p className="mt-1 text-sm text-ink-muted">
            The admin panel, for monitoring Launchpad.
          </p>
          <div className="mt-6">
            {ready ? (
              <Suspense fallback={<div className="h-64" />}>
                <AdminLoginForm />
              </Suspense>
            ) : (
              <p
                role="alert"
                className="rounded-xl bg-accent-soft px-3.5 py-3 text-sm text-accent-strong"
              >
                Admin access is not set up on this server. Add ADMIN_EMAIL,
                ADMIN_PASSWORD_HASH (made with npm run admin:hash) and
                ADMIN_SESSION_SECRET, then restart.
              </p>
            )}
          </div>
        </div>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-ink-muted">
          <ShieldCheck aria-hidden className="size-3.5" />
          Sessions last {SESSION_HOURS} hours. Every sign-in is logged.
        </p>
      </div>
    </main>
  );
}
