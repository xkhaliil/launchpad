"use client";

import { RotateCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** "Updated 14:05" and a button that reloads the page's figures. */
export function Refresh({ at }: { at: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      onClick={() => start(() => router.refresh())}
      disabled={pending}
      aria-label={`Refresh the figures (updated ${at})`}
      className="inline-flex h-9 items-center gap-2 rounded-full border border-ink/15 bg-surface px-3.5 text-sm text-ink-muted transition-colors hover:border-ink/35 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait"
    >
      <RotateCw
        aria-hidden
        className={`size-3.5 ${pending ? "animate-spin" : ""}`}
      />
      {pending ? "Refreshing…" : `Updated ${at}`}
    </button>
  );
}
