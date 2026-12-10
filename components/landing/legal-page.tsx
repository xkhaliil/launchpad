import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./ui";

/*
 * The privacy policy and the terms: a plain reading page. Who runs
 * Launchpad and how to reach them come from LEGAL_NAME and CONTACT_EMAIL
 * (.env.example), never written into the code.
 */

export function operator() {
  const name = process.env.LEGAL_NAME?.trim();
  const email = process.env.CONTACT_EMAIL?.trim();
  return {
    /** "Launchpad is run by …", or null when not set. */
    name: name || null,
    email: email || null,
  };
}

/** How to reach the operator, as a sentence ending. */
export function Contact() {
  const { email } = operator();
  return email ? (
    <a href={`mailto:${email}`}>{email}</a>
  ) : (
    <>the reply address of any email Launchpad has sent you</>
  );
}

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          aria-label="Launchpad home"
          className="rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <Logo />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Back to the site
        </Link>
      </header>
      <main
        id="main"
        className="mx-auto w-full max-w-3xl flex-1 px-5 pt-10 pb-24 sm:px-8"
      >
        <h1 className="text-4xl leading-tight font-medium tracking-tight sm:text-5xl">
          {title}
        </h1>
        <p className="mt-3 text-sm text-ink-muted">Last updated {updated}</p>
        <article className="mt-10 space-y-5 text-[15px] leading-7 text-ink/85 [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2 [&_h2]:scroll-mt-24 [&_h2]:pt-6 [&_h2]:text-xl [&_h2]:font-medium [&_h2]:tracking-tight [&_h2]:text-ink [&_li]:pl-1 [&_strong]:font-medium [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
          {children}
        </article>
      </main>
    </div>
  );
}
