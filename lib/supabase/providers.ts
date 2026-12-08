"use client";

import { useEffect, useState } from "react";
import { supabaseEnv } from "./env";

/** The sign-in providers besides email. */
export type Provider = "github" | "google";

export const PROVIDERS: { id: Provider; name: string }[] = [
  { id: "github", name: "GitHub" },
  { id: "google", name: "Google" },
];

export const providerName = (provider: Provider) =>
  provider === "github" ? "GitHub" : "Google";

/**
 * Which providers are switched on in Supabase (Authentication → Sign In /
 * Providers), from its public auth settings. A provider that is off would
 * open Supabase's raw error page, so buttons explain instead. Null while
 * unknown.
 */
export function useEnabledProviders(): Record<Provider, boolean> | null {
  const [enabled, setEnabled] = useState<Record<Provider, boolean> | null>(
    null,
  );
  useEffect(() => {
    const env = supabaseEnv();
    if (!env) return;
    const controller = new AbortController();
    // The publishable key is meant for exactly this kind of public call.
    fetch(`${env.url}/auth/v1/settings`, {
      headers: { apikey: env.key },
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((settings: { external?: Record<string, boolean> } | null) => {
        if (!settings?.external) return;
        setEnabled({
          github: settings.external.github === true,
          google: settings.external.google === true,
        });
      })
      // Unknown: the buttons stay; a failure is explained after the click.
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return enabled;
}

/** Where a provider sends the browser back to, through /auth/callback. */
export function callbackUrl(options: {
  next?: string | null;
  link?: Provider;
}) {
  const url = new URL("/auth/callback", window.location.origin);
  if (options.next) url.searchParams.set("next", options.next);
  if (options.link) url.searchParams.set("link", options.link);
  return url.toString();
}
