"use client";

import {
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Settings,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import type { SessionUser } from "@/lib/auth/session";
import { signOut } from "@/lib/supabase/sign-out";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const item = `flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm text-ink/80 transition-colors hover:bg-ink/5 hover:text-ink ${focusRing}`;

/** The signed-in visitor's avatar in the navbar, opening a small menu. */
export function AccountMenu({ user }: { user: SessionUser }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // The page stays in memory when the app opens: come back to it closed.
  useLayoutEffect(() => () => setOpen(false), []);

  const close = () => setOpen(false);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`Account menu, signed in as ${user.name}`}
        title={user.name}
        onClick={() => setOpen((value) => !value)}
        className={`grid size-9 place-items-center rounded-full ring-2 ring-surface/70 transition-shadow hover:ring-ink/20 ${focusRing}`}
      >
        <Avatar
          name={user.name}
          src={user.avatarUrl}
          className="size-9 text-sm font-semibold"
        />
      </button>
      {open ? (
        <div
          id={id}
          className="absolute top-full right-0 z-50 mt-2 w-64 rounded-2xl border border-line bg-surface p-1.5 shadow-float transition-[opacity,translate] duration-200 starting:-translate-y-1 starting:opacity-0"
        >
          <div className="px-3 pt-2 pb-2.5">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-ink-muted">{user.email}</p>
          </div>
          <Link href="/dashboard" onClick={close} className={item}>
            <LayoutDashboard
              aria-hidden
              className="size-4"
              strokeWidth={1.75}
            />
            Dashboard
          </Link>
          <Link href="/settings" onClick={close} className={item}>
            <Settings aria-hidden className="size-4" strokeWidth={1.75} />
            Settings
          </Link>
          {user.plan === "free" ? (
            <Link href="/settings#plan" onClick={close} className={item}>
              <Sparkles
                aria-hidden
                className="size-4 text-accent"
                strokeWidth={1.75}
              />
              Upgrade to Pro
            </Link>
          ) : null}
          <div aria-hidden className="mx-3 my-1 h-px bg-line" />
          <button
            type="button"
            disabled={leaving}
            onClick={async () => {
              setLeaving(true);
              await signOut();
            }}
            className={`${item} disabled:cursor-wait disabled:opacity-60`}
          >
            {leaving ? (
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
            ) : (
              <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
            )}
            {leaving ? "Logging out…" : "Log out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
