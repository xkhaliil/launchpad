import type { Metadata } from "next";
import Link from "next/link";
import { buttonPrimary, buttonSecondary, Logo } from "@/components/landing/ui";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

/** Any address that leads nowhere: the brand, what happened, ways back. */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 sm:px-8">
        <Link
          href="/"
          aria-label="Launchpad home"
          className="rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <Logo />
        </Link>
      </header>
      <main
        id="main"
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 pb-24 sm:px-8"
      >
        <p className="font-mono text-sm tracking-[0.16em] text-accent uppercase">
          Error 404
        </p>
        <h1 className="mt-4 text-5xl leading-[1.05] font-medium tracking-tight text-balance sm:text-6xl">
          This page does not exist.
        </h1>
        <p className="mt-5 max-w-lg text-lg leading-8 text-ink-muted">
          The link may be old or mistyped. Your profile, CV and applications are
          where you left them.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Link href="/" className={`${buttonPrimary} h-12 px-6 text-base`}>
            Back to home
          </Link>
          <Link
            href="/dashboard"
            className={`${buttonSecondary} h-12 px-6 text-base`}
          >
            Open your dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}
