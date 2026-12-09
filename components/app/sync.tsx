"use client";

import { Check, CloudOff, LoaderCircle, RotateCw, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { dismiss, useNotices } from "@/lib/state/notices";
import { toLogin } from "@/lib/state/navigate";
import {
  flushSaves,
  reloadAppState,
  useAppState,
  useSyncStatus,
} from "@/lib/state/store";
import { btn } from "./ui";

/*
 * The app's link to the database, as the student sees it: a quiet loading
 * state, a save indicator, and short notices when something needs attention.
 */

/** "Saving…", "Saved" or "Not saved", next to the readiness meter. */
export function SyncIndicator() {
  const status = useSyncStatus();
  if (status.phase !== "ready") return null;
  const look = status.saving
    ? {
        icon: <LoaderCircle className="size-3.5 animate-spin" />,
        text: "Saving…",
      }
    : status.error
      ? { icon: <CloudOff className="size-3.5" />, text: "Not saved" }
      : { icon: <Check className="size-3.5" />, text: "Saved" };
  return (
    <button
      type="button"
      onClick={() => void flushSaves()}
      title={status.error ?? "Your changes are saved to your account."}
      aria-live="polite"
      className={`hidden h-10 items-center gap-1.5 rounded-full px-2.5 text-xs transition-colors hover:bg-ink/5 sm:flex ${
        status.error ? "text-danger" : "text-ink-muted"
      }`}
    >
      {look.icon}
      {look.text}
    </button>
  );
}

/** Short messages, bottom right, above the phone tab bar. */
export function Notices() {
  const notices = useNotices();
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-24 z-[60] flex flex-col items-end gap-2 sm:left-auto lg:bottom-6 print:hidden"
    >
      {notices.map((notice) => (
        <div
          key={notice.id}
          role={notice.tone === "error" ? "alert" : "status"}
          className={`pointer-events-auto flex max-w-sm items-start gap-3 rounded-2xl px-4 py-3 text-sm shadow-float transition-[opacity,translate] duration-300 starting:translate-y-2 starting:opacity-0 ${
            notice.tone === "error"
              ? "bg-ink text-paper"
              : "bg-success-soft text-success"
          }`}
        >
          <span className="min-w-0 flex-1">{notice.text}</span>
          <button
            type="button"
            onClick={() => dismiss(notice.id)}
            aria-label="Dismiss"
            className="-mr-1 grid size-6 shrink-0 place-items-center rounded-full opacity-70 hover:opacity-100"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}

/**
 * Shows the screen once the student's data has loaded; sends signed-out
 * visitors to log in and new accounts to onboarding.
 */
export function StateGate({ children }: { children: ReactNode }) {
  const status = useSyncStatus();
  const state = useAppState();
  const router = useRouter();
  const pathname = usePathname();
  const needsOnboarding =
    status.phase === "ready" && !state.onboarded && pathname !== "/onboarding";

  useEffect(() => {
    if (status.phase === "signed-out") {
      toLogin(pathname);
    } else if (needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [status.phase, needsOnboarding, pathname, router]);

  const ready = status.phase === "ready" && !needsOnboarding;
  const waiting =
    status.phase === "error" ? (
      <div className="mx-auto max-w-md py-24 text-center">
        <CloudOff className="mx-auto size-8 text-ink-muted" aria-hidden />
        <p className="mt-4 font-medium">{status.error}</p>
        <button
          type="button"
          className={`${btn.primary} mt-6`}
          onClick={() => reloadAppState()}
        >
          <RotateCw className="size-4" aria-hidden />
          Try again
        </button>
      </div>
    ) : (
      <div
        aria-busy="true"
        aria-label="Loading your data"
        className="space-y-6"
      >
        <div className="h-10 w-48 animate-pulse rounded-xl bg-ink/6" />
        <div className="h-5 w-72 animate-pulse rounded-lg bg-ink/5" />
        <div className="h-64 animate-pulse rounded-[2rem] bg-ink/5" />
      </div>
    );

  // The screen is always rendered (Next checks it while pre-rendering), but
  // hidden until the data is in. The key mounts it afresh with real data.
  return (
    <>
      {ready ? null : waiting}
      <div key={ready ? "ready" : "waiting"} hidden={!ready}>
        {children}
      </div>
    </>
  );
}
