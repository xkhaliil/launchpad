"use client";

import { Eye, EyeOff, Lock } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  type FormEvent,
  startTransition,
  useActionState,
  useId,
  useState,
} from "react";
import { adminLogin, type LoginState } from "@/app/actions/admin";
import { buttonPrimary } from "@/components/landing/ui";
import { createClient } from "@/lib/supabase/client";
import {
  callbackUrl,
  type Provider,
  providerName,
  useEnabledProviders,
} from "@/lib/supabase/providers";
import { GithubIcon, GoogleIcon } from "./provider-icons";

/*
 * Sign-in with Supabase Auth (plan.md, section 4): GitHub, Google, or a
 * one-time link sent by email. All three come back through /auth/callback,
 * which starts the session and sends new accounts to onboarding.
 *
 * On the log-in page, an email at the admin's domain (from ADMIN_EMAIL,
 * passed in by the server) shows a password field instead: the admin
 * panel's own sign-in (app/actions/admin.ts), limited and logged.
 */

/** Only paths inside the app, never another site. */
function safeNext(value: string | null): string | null {
  return value && value.startsWith("/") && !value.startsWith("//")
    ? value
    : null;
}

/** Supabase's messages, in plain words. */
function explain(message: string, mode: "signup" | "login"): string {
  if (/signups? not allowed|user not found/i.test(message)) {
    return mode === "login"
      ? "There is no account with this email. Create one instead."
      : "Sign-ups are switched off for now.";
  }
  if (/provider is not enabled|unsupported provider/i.test(message)) {
    return "This sign-in option is not switched on yet. Use email for now.";
  }
  if (/rate limit|only request this after/i.test(message)) {
    return "Too many emails were sent just now. Wait a minute and try again.";
  }
  // The sign-in service did not answer (offline, or Supabase is down or
  // paused): the browser only says "Failed to fetch".
  if (
    /failed to fetch|fetch failed|networkerror|load failed|^\{\}$/i.test(
      message,
    )
  ) {
    return "Signing in is not available right now. Check your connection, or try again in a few minutes.";
  }
  if (/invalid.*email|unable to validate email|email.*invalid/i.test(message)) {
    return "That email address does not look right. Check it and try again.";
  }
  if (/user already registered|already been registered/i.test(message)) {
    return mode === "signup"
      ? "There is already an account with this email. Log in instead."
      : "Check your inbox for the sign-in link.";
  }
  if (/error sending|smtp|sending.*email/i.test(message)) {
    return "The sign-in email could not be sent just now. Try again in a few minutes.";
  }
  if (/database error|unexpected|internal|server error/i.test(message)) {
    return "Signing in is not available right now. Try again in a few minutes.";
  }
  // Anything else: never the sign-in service's own wording, which is
  // technical and can say more about the backend than it should.
  console.warn("Sign-in failed:", message);
  return "Signing in did not work. Try again, or choose another way to sign in.";
}

const providerButton =
  "flex h-12 w-full items-center justify-center gap-3 rounded-full border border-ink/20 bg-surface text-base font-medium text-ink transition-colors hover:border-ink/45 hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60";

export function AuthForm({
  mode,
  adminDomain = null,
}: {
  mode: "signup" | "login";
  /** The admin's email domain, on the log-in page when the panel is set up. */
  adminDomain?: string | null;
}) {
  const emailId = useId();
  const passwordId = useId();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [adminState, adminAction, adminPending] = useActionState<
    LoginState,
    FormData
  >(adminLogin, { error: null, email: "" });
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<Provider | "email" | null>(null);
  const enabled = useEnabledProviders();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(
    params.get("error") === "link"
      ? "That sign-in link has expired or was already used. Ask for a new one."
      : params.get("error") === "provider"
        ? "Signing in was cancelled or did not finish. Try again."
        : null,
  );

  const callback = () => callbackUrl({ next });

  const forAdmin =
    mode === "login" &&
    adminDomain !== null &&
    email.trim().toLowerCase().endsWith(`@${adminDomain}`);

  const asAdmin = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const form = new FormData();
    form.set("email", email.trim());
    form.set("password", password);
    form.set("next", "/admin");
    startTransition(() => adminAction(form));
  };

  const withProvider = async (provider: Provider) => {
    // Switched off in Supabase: say so here instead of opening its error page.
    if (enabled && !enabled[provider]) {
      setError(
        `${providerName(provider)} sign-in is not switched on yet. Use your email for now.`,
      );
      return;
    }
    setBusy(provider);
    setError(null);
    const { error: failure } = await createClient().auth.signInWithOAuth({
      provider,
      options: { redirectTo: callback() },
    });
    // On success the browser is already on its way to the provider.
    if (failure) {
      setError(explain(failure.message, mode));
      setBusy(null);
    }
  };

  const withEmail = async (event: FormEvent) => {
    event.preventDefault();
    setBusy("email");
    setError(null);
    const { error: failure } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: callback(),
        // Log in never creates an account by mistake.
        shouldCreateUser: mode === "signup",
      },
    });
    setBusy(null);
    if (failure) setError(explain(failure.message, mode));
    else setSentTo(email.trim());
  };

  if (sentTo) {
    return (
      <div role="status">
        <p className="text-lg font-medium">Check your inbox</p>
        <p className="mt-2 leading-7 text-ink-muted">
          We sent a sign-in link to <span className="text-ink">{sentTo}</span>.
          Open it on this device to continue. It works once and expires after an
          hour.
        </p>
        <button
          type="button"
          onClick={() => setSentTo(null)}
          className="mt-6 rounded text-sm font-semibold underline decoration-ink/30 underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Use another email
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => withProvider("github")}
          disabled={busy !== null}
          className={providerButton}
        >
          <GithubIcon />
          {busy === "github" ? "Opening GitHub…" : "Continue with GitHub"}
        </button>
        <button
          type="button"
          onClick={() => withProvider("google")}
          disabled={busy !== null}
          className={providerButton}
        >
          <GoogleIcon />
          {busy === "google" ? "Opening Google…" : "Continue with Google"}
        </button>
      </div>

      <div
        aria-hidden
        className="my-6 flex items-center gap-4 font-mono text-xs tracking-[0.16em] text-ink-muted uppercase"
      >
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={forAdmin ? asAdmin : withEmail}>
        <label htmlFor={emailId} className="text-sm font-medium">
          Email
        </label>
        <input
          id={emailId}
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-2 block h-12 w-full rounded-xl border border-line bg-paper px-4 text-base text-ink transition-colors placeholder:text-ink-muted/60 hover:border-ink/30 focus:border-accent focus:bg-surface focus:outline-2 focus:outline-offset-0 focus:outline-accent/25"
        />
        {forAdmin ? (
          <div className="mt-4 transition-[opacity,translate] duration-300 starting:-translate-y-1 starting:opacity-0">
            <label htmlFor={passwordId} className="text-sm font-medium">
              Admin password
            </label>
            <div className="relative mt-2">
              <input
                id={passwordId}
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                required
                autoFocus
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="block h-12 w-full rounded-xl border border-line bg-paper pr-12 pl-4 text-base text-ink transition-colors hover:border-ink/30 focus:border-accent focus:bg-surface focus:outline-2 focus:outline-offset-0 focus:outline-accent/25"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={
                  showPassword ? "Hide the password" : "Show the password"
                }
                aria-pressed={showPassword}
                className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
              >
                {showPassword ? (
                  <EyeOff aria-hidden className="size-4" />
                ) : (
                  <Eye aria-hidden className="size-4" />
                )}
              </button>
            </div>
          </div>
        ) : null}
        <button
          type="submit"
          disabled={forAdmin ? adminPending || !password : busy !== null}
          className={`${buttonPrimary} mt-4 h-12 w-full px-6 text-base`}
        >
          {forAdmin ? (
            <>
              <Lock aria-hidden className="size-4" />
              {adminPending ? "Checking…" : "Sign in to the admin panel"}
            </>
          ) : busy === "email" ? (
            "Sending…"
          ) : (
            "Email me a sign-in link"
          )}
        </button>
      </form>

      {forAdmin && adminState.error ? (
        <p
          role="alert"
          className="mt-6 rounded-2xl bg-danger/8 p-4 text-sm leading-6 text-danger"
        >
          {adminState.error}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-6 rounded-2xl bg-accent-soft p-4 text-sm leading-6 text-accent-strong"
        >
          {error}
        </p>
      ) : null}

      {mode === "signup" ? (
        <p className="mt-6 text-xs leading-5 text-ink-muted">
          By creating an account you accept the{" "}
          <Link href="/terms" className="underline underline-offset-2">
            terms of use
          </Link>{" "}
          and the{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            privacy policy
          </Link>
          .
        </p>
      ) : null}

      <p className="mt-7 text-sm text-ink-muted">
        {mode === "signup" ? "Already have an account? " : "New here? "}
        <Link
          href={mode === "signup" ? "/login" : "/signup"}
          className="rounded font-semibold text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {mode === "signup" ? "Log in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
