"use client";

import { Check, ChevronDown, KeyRound, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  activeAiLabel,
  type AiVendor,
  modelLabel,
  vendorInfo,
} from "@/lib/core/ai-vendors";
import { chooseAi } from "@/lib/state/ai-keys";
import { notify } from "@/lib/state/notices";
import { useAppState } from "@/lib/state/store";

/*
 * The top bar's AI switch: which AI writes the next draft. Launchpad's free
 * AI, or one of the student's own keys (added in Settings).
 */

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function AiSwitcher() {
  const { ai } = useAppState();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) =>
      event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label = activeAiLabel(ai);
  const options: {
    choice: AiVendor | null;
    name: string;
    detail: string;
    disabled?: boolean;
  }[] = [
    {
      choice: null,
      name: "Launchpad AI",
      detail: ai.launchpad ? "Free" : "Not set up: templates",
    },
    ...ai.keys.map((key) => ({
      choice: key.vendor,
      name: vendorInfo(key.vendor).name,
      detail: `${modelLabel(key.vendor, key.model)} · your key`,
    })),
  ];

  const choose = async (choice: AiVendor | null) => {
    setOpen(false);
    if (choice === ai.choice) return;
    setBusy(true);
    const done = await chooseAi(choice);
    setBusy(false);
    if (done) {
      notify(
        `Drafts now use ${choice ? vendorInfo(choice).name : "Launchpad AI"}.`,
        "success",
      );
    }
  };

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="ai-menu"
        aria-label={`AI for drafts: ${label}. Change`}
        disabled={busy}
        onClick={() => setOpen((value) => !value)}
        className={`flex h-10 items-center gap-1.5 rounded-full bg-surface px-3 text-sm ring-1 ring-line transition-colors hover:ring-ink/30 disabled:opacity-60 ${focusRing}`}
      >
        <Sparkles className="size-4 text-accent" aria-hidden />
        <span className="hidden max-w-36 truncate xl:inline">{label}</span>
        <ChevronDown className="size-3.5 text-ink/40" aria-hidden />
      </button>
      {open ? (
        <div
          id="ai-menu"
          role="menu"
          aria-label="AI for your drafts"
          className="absolute top-full right-0 z-50 mt-2 w-72 rounded-2xl border border-line bg-surface p-1.5 shadow-float transition-[opacity,translate] duration-200 starting:-translate-y-1 starting:opacity-0"
        >
          <p className="px-3 pt-2 pb-2 text-xs text-ink-muted">
            AI for your drafts
          </p>
          {options.map((option) => {
            const current = option.choice === ai.choice;
            return (
              <button
                key={option.choice ?? "launchpad"}
                type="button"
                role="menuitemradio"
                aria-checked={current}
                onClick={() => choose(option.choice)}
                className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-ink/5 ${focusRing}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{option.name}</span>
                  <span className="block truncate text-xs text-ink-muted">
                    {option.detail}
                  </span>
                </span>
                {current ? (
                  <Check className="size-4 shrink-0 text-accent" aria-hidden />
                ) : null}
              </button>
            );
          })}
          <div className="my-1.5 border-t border-line" />
          <Link
            href="/settings#ai"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm text-ink/80 hover:bg-ink/5 hover:text-ink ${focusRing}`}
          >
            <KeyRound className="size-4" aria-hidden />
            {ai.keys.length ? "Manage your AI keys" : "Use your own AI key"}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
