"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { setTheme, type ThemeChoice, useTheme } from "@/lib/theme";

/** One tap between light and dark (the top bars). */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className={`grid size-10 shrink-0 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${className}`}
    >
      {theme === "dark" ? (
        <Sun aria-hidden className="size-4.5" strokeWidth={1.75} />
      ) : (
        <Moon aria-hidden className="size-4.5" strokeWidth={1.75} />
      )}
    </button>
  );
}

/** The same switch as a row in a menu or sheet, labelled in words. */
export function ThemeMenuItem({
  className = "",
  iconClassName = "size-4",
}: {
  className?: string;
  iconClassName?: string;
}) {
  const { theme } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <button type="button" onClick={() => setTheme(next)} className={className}>
      <Icon aria-hidden className={iconClassName} strokeWidth={1.75} />
      {theme === "dark" ? "Light mode" : "Dark mode"}
    </button>
  );
}

const CHOICES: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Same as device", icon: Monitor },
];

/** Light, dark, or the device's setting (Settings → Appearance). */
export function ThemeChoices() {
  const { choice } = useTheme();
  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className="grid grid-cols-1 gap-2 sm:grid-cols-3"
    >
      {CHOICES.map((item) => {
        const active = choice === item.value;
        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(item.value)}
            className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 text-left text-[15px] ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              active
                ? "bg-ink/5 font-medium ring-ink"
                : "ring-line hover:ring-ink/30"
            }`}
          >
            <item.icon aria-hidden className="size-4.5" strokeWidth={1.75} />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
