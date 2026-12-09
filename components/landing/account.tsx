import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { AccountMenu } from "./account-menu";
import { buttonPrimary, buttonSecondary } from "./ui";

/*
 * The parts of the landing page that depend on who is visiting. Each is an
 * async server component behind a Suspense boundary (app/page.tsx), with the
 * visitor's version as the fallback: the links are in the page's HTML even
 * before (or without) scripts, and signed-in visitors see their own.
 */

/** Right-hand side of the navbar: an account menu when signed in, buttons when not. */
export async function Account() {
  const user = await getCurrentUser();
  return user ? <AccountMenu user={user} /> : <AuthButtons />;
}

/** Log in and sign up. */
export function AuthButtons() {
  return (
    <div className="flex items-center gap-1.5">
      <Link
        href="/login"
        className="hidden rounded-full px-3.5 py-2 text-[15px] font-medium text-ink transition-colors hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:block"
      >
        Log in
      </Link>
      <Link
        href="/signup"
        className={`${buttonPrimary} h-10 shrink-0 px-4 text-sm whitespace-nowrap sm:h-9`}
      >
        Sign up
      </Link>
    </div>
  );
}

/** Bottom of the phone menu: a way into the app, or the sign-in links. */
export async function MobileAccount() {
  const user = await getCurrentUser();
  return user ? (
    <Link
      href="/dashboard"
      className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-full bg-paper text-base font-medium text-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glow-1 active:bg-paper/85"
    >
      Go to dashboard
    </Link>
  ) : (
    <MobileAuthLinks />
  );
}

/** Log in and sign up as two full-width buttons, for the dark phone menu. */
export function MobileAuthLinks() {
  const base =
    "inline-flex h-12 items-center justify-center rounded-full text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glow-1";
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <Link
        href="/login"
        className={`${base} border border-paper/25 text-paper active:bg-paper/10`}
      >
        Log in
      </Link>
      <Link
        href="/signup"
        className={`${base} bg-paper text-ink active:bg-paper/85`}
      >
        Sign up
      </Link>
    </div>
  );
}

/** The main button: "Get started" for visitors, the dashboard when signed in. */
export function StartLink({
  signedIn,
  className,
}: {
  signedIn: boolean;
  className: string;
}) {
  return (
    <Link
      href={signedIn ? "/dashboard" : "/signup"}
      data-magnetic
      className={`${buttonPrimary} ${className}`}
    >
      {signedIn ? "Go to dashboard" : "Get started"}
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}

export async function StartButton({ className }: { className: string }) {
  const user = await getCurrentUser();
  return <StartLink signedIn={user !== null} className={className} />;
}

/** The closing call to action: start or log in, or back to the dashboard. */
export function FinalLinks({ signedIn }: { signedIn: boolean }) {
  const size = "h-12 w-full px-6 text-base sm:w-auto";
  return (
    <>
      <StartLink signedIn={signedIn} className={size} />
      {signedIn ? null : (
        <Link href="/login" className={`${buttonSecondary} ${size}`}>
          Log in
        </Link>
      )}
    </>
  );
}

export async function FinalButtons() {
  const user = await getCurrentUser();
  return <FinalLinks signedIn={user !== null} />;
}
