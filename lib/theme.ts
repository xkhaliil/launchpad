"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./theme-script";

/*
 * Light or dark. The choice is kept in this browser; "system" follows the
 * device. app/layout.tsx applies it before the first paint (THEME_SCRIPT in
 * lib/theme-script.ts), so a page never flashes the wrong colours; this
 * keeps it in step after.
 */

export type ThemeChoice = "light" | "dark" | "system";
export type Theme = "light" | "dark";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function readChoice(): ThemeChoice {
  try {
    const value = window.localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

const systemDark = () =>
  window.matchMedia("(prefers-color-scheme: dark)").matches;

function resolve(choice: ThemeChoice): Theme {
  return choice === "system" ? (systemDark() ? "dark" : "light") : choice;
}

function apply(choice: ThemeChoice) {
  document.documentElement.setAttribute("data-theme", resolve(choice));
}

export function setTheme(choice: ThemeChoice) {
  try {
    if (choice === "system") window.localStorage.removeItem(THEME_KEY);
    else window.localStorage.setItem(THEME_KEY, choice);
  } catch {
    // Private mode: the choice lasts this visit.
  }
  apply(choice);
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // The device switching between light and dark, while "system" is chosen.
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    if (readChoice() === "system") {
      apply("system");
      emit();
    }
  };
  media.addEventListener("change", onSystem);
  // Another tab changed the choice.
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY) {
      apply(readChoice());
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onSystem);
    window.removeEventListener("storage", onStorage);
  };
}

/** The choice ("system" too) and what it gives now. */
export function useTheme(): { choice: ThemeChoice; theme: Theme } {
  const choice = useSyncExternalStore<ThemeChoice>(
    subscribe,
    readChoice,
    () => "system",
  );
  const theme = useSyncExternalStore<Theme>(
    subscribe,
    () =>
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "dark"
        : "light",
    () => "light",
  );
  return { choice, theme };
}
