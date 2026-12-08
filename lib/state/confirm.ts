"use client";

import { type ReactNode, useSyncExternalStore } from "react";

/*
 * Asking before an action that deletes, replaces, publishes or writes to
 * another service. Any code calls `confirmAction` and awaits the answer; the
 * one dialog (components/app/confirm-dialog.tsx, in the app shell) shows the
 * question.
 */

export type ConfirmRequest = {
  title: string;
  /** What happens, in a sentence or two: what changes, and whether it can be undone. */
  body?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** "danger" for what cannot be undone or takes something away. */
  tone?: "danger" | "default";
  /** For the gravest actions: the word to type before confirming. */
  typeToConfirm?: string;
};

type Pending = ConfirmRequest & { id: number; resolve: (yes: boolean) => void };

let pending: Pending | null = null;
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

/** Resolves true when the student confirms, false when they cancel. */
export function confirmAction(request: ConfirmRequest): Promise<boolean> {
  // A question already open is answered "no": only one at a time.
  pending?.resolve(false);
  return new Promise((resolve) => {
    const id = nextId++;
    pending = {
      ...request,
      id,
      resolve: (yes) => {
        if (pending?.id === id) {
          pending = null;
          emit();
        }
        resolve(yes);
      },
    };
    emit();
  });
}

/** The open question, if any. */
export function currentConfirm(): ConfirmRequest | null {
  return pending;
}

export function answerConfirm(yes: boolean) {
  pending?.resolve(yes);
}

export function useConfirmRequest(): Pending | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => pending,
    () => null,
  );
}
