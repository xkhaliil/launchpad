"use client";

import { useSyncExternalStore } from "react";

/* Short messages for things that happen out of sight (a save, a GitHub call). */

export type Notice = { id: number; text: string; tone: "error" | "success" };

let notices: Notice[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const EMPTY: Notice[] = [];

function emit() {
  for (const listener of listeners) listener();
}

export function dismiss(id: number) {
  notices = notices.filter((notice) => notice.id !== id);
  emit();
}

export function notify(text: string, tone: Notice["tone"] = "error") {
  // The same message twice in a row is shown once.
  if (notices.some((notice) => notice.text === text)) return;
  const id = nextId++;
  notices = [...notices, { id, text, tone }].slice(-3);
  emit();
  setTimeout(() => dismiss(id), tone === "error" ? 8000 : 4000);
}

export function useNotices(): Notice[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => notices,
    () => EMPTY,
  );
}
