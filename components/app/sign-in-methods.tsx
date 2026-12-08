"use client";

import type { UserIdentity } from "@supabase/supabase-js";
import { Mail } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { GithubIcon, GoogleIcon } from "@/components/auth/provider-icons";
import { notify } from "@/lib/state/notices";
import { flushSaves } from "@/lib/state/store";
import { ask } from "@/lib/state/questions";
import { createClient } from "@/lib/supabase/client";
import {
  callbackUrl,
  type Provider,
  PROVIDERS,
  providerName,
  useEnabledProviders,
} from "@/lib/supabase/providers";
import { Badge, btn, listClass } from "./ui";

/*
 * The ways a student can sign in: the email link, GitHub and Google. One is
 * there from sign-up; the others connect here (Supabase "manual linking"),
 * so the same account opens with any of them.
 */

type Identities = UserIdentity[] | "unavailable" | null;

/** Supabase's linking errors, in plain words. */
function explain(code: string | undefined, provider: Provider): string {
  const name = providerName(provider);
  switch (code) {
    case "identity_already_exists":
      return `That ${name} account already signs in to another Launchpad account. Use a different one, or delete the other account first.`;
    case "manual_linking_disabled":
      return process.env.NODE_ENV === "development"
        ? "Connecting a second sign-in method is switched off in Supabase: Authentication → Sign In / Providers → Allow manual linking."
        : "Connecting another sign-in method is not available yet.";
    case "single_identity_not_deletable":
      return "Keep at least one way to sign in.";
    case "access_denied":
      return `Connecting ${name} was cancelled.`;
    default:
      return `${name} could not be connected. Try again.`;
  }
}

/** What to show for a connected identity: the GitHub login or the email. */
function accountOf(identity: UserIdentity): string {
  const data = identity.identity_data ?? {};
  if (identity.provider === "github" && typeof data.user_name === "string") {
    return `@${data.user_name}`;
  }
  return typeof data.email === "string" ? data.email : "Connected";
}

/** Back from GitHub or Google (?link=…&linked=1 or &link_error=…). */
function useLinkReturn(reload: () => void) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const link = params.get("link");
    if (link !== "github" && link !== "google") return;
    const failure = params.get("link_error");
    const linked = params.get("linked");
    for (const key of ["link", "link_error", "linked"]) params.delete(key);
    const rest = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`,
    );
    if (failure) notify(explain(failure, link));
    else if (linked) {
      notify(
        `${providerName(link)} is connected. You can sign in with it too.`,
        "success",
      );
      reload();
    }
  }, [reload]);
}

export function SignInMethods() {
  const [identities, setIdentities] = useState<Identities>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const enabled = useEnabledProviders();

  const reload = useCallback(() => {
    void createClient()
      .auth.getUserIdentities()
      .then(({ data, error }) =>
        // No Supabase session (e.g. the local test user): nothing to manage.
        setIdentities(error ? "unavailable" : data.identities),
      );
  }, []);

  useEffect(reload, [reload]);
  useLinkReturn(reload);

  if (identities === "unavailable") {
    return (
      <p className="text-sm text-ink-muted">
        Sign-in methods show here when you are signed in with Supabase.
      </p>
    );
  }

  const find = (provider: string) =>
    identities?.find((identity) => identity.provider === provider);
  const count = identities?.length ?? 0;
  const email = find("email");

  const connect = async (provider: Provider) => {
    if (enabled && !enabled[provider]) {
      notify(`${providerName(provider)} sign-in is not switched on yet.`);
      return;
    }
    setBusy(provider);
    await flushSaves();
    const { error } = await createClient().auth.linkIdentity({
      provider,
      options: {
        redirectTo: callbackUrl({ next: "/settings", link: provider }),
      },
    });
    // On success the browser is already on its way to the provider.
    if (error) {
      notify(explain(error.code, provider));
      setBusy(null);
    }
  };

  const remove = async (provider: Provider, identity: UserIdentity) => {
    if (!(await ask.removeSignIn(providerName(provider)))) return;
    setBusy(provider);
    const { error } = await createClient().auth.unlinkIdentity(identity);
    setBusy(null);
    if (error) {
      notify(explain(error.code, provider));
      return;
    }
    notify(
      `${providerName(provider)} was removed from your sign-in methods.`,
      "success",
    );
    reload();
  };

  return (
    <ul className={listClass} aria-busy={identities === null}>
      <li className="flex min-h-14 items-center gap-3 py-2.5 text-sm">
        <Mail className="size-5 shrink-0 text-ink-muted" aria-hidden />
        <span className="font-medium">Email link</span>
        <span className="ml-auto min-w-0 truncate text-right text-ink-muted">
          {identities === null ? "…" : email ? accountOf(email) : "Not used"}
        </span>
      </li>
      {PROVIDERS.map(({ id, name }) => {
        const identity = find(id);
        return (
          <li
            key={id}
            className="flex min-h-14 items-center gap-3 py-2.5 text-sm"
          >
            {id === "github" ? <GithubIcon /> : <GoogleIcon />}
            <span className="font-medium">{name}</span>
            <span className="ml-auto flex min-w-0 items-center gap-3">
              {identities === null ? (
                <span className="text-ink-muted">…</span>
              ) : identity ? (
                <>
                  <span className="min-w-0 truncate">
                    <Badge tone="success">{accountOf(identity)}</Badge>
                  </span>
                  {count > 1 ? (
                    <button
                      type="button"
                      className={btn.small}
                      disabled={busy !== null}
                      onClick={() => remove(id, identity)}
                      aria-label={`Remove ${name} sign-in`}
                    >
                      {busy === id ? "Removing…" : "Remove"}
                    </button>
                  ) : null}
                </>
              ) : (
                <button
                  type="button"
                  className={btn.small}
                  disabled={busy !== null}
                  onClick={() => connect(id)}
                  aria-label={`Connect ${name} sign-in`}
                >
                  {busy === id ? "Opening…" : "Connect"}
                </button>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
