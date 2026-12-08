"use client";

import { CircleAlert, TriangleAlert } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
  answerConfirm,
  type ConfirmRequest,
  useConfirmRequest,
} from "@/lib/state/confirm";
import { btn, inputClass } from "./ui";

/*
 * The one confirmation dialog (lib/state/confirm.ts). A native <dialog>, so
 * focus stays inside, Escape cancels and the page behind is inert. Danger
 * questions start on Cancel, so pressing Enter by habit does nothing harmful.
 */

export function ConfirmDialog() {
  const request = useConfirmRequest();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (request && !element.open) element.showModal();
    if (!request && element.open) element.close();
    // Opening moves focus to the dialog; then to where the question starts.
    if (request) {
      element.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
  }, [request]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={request ? `confirm-${request.id}-title` : undefined}
      aria-describedby={
        request?.body ? `confirm-${request.id}-body` : undefined
      }
      // Escape: a cancel, answered here so the dialog closes through state.
      onCancel={(event) => {
        event.preventDefault();
        answerConfirm(false);
      }}
      // A click on the backdrop lands on the dialog itself.
      onClick={(event) => {
        if (event.target === event.currentTarget) answerConfirm(false);
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-surface p-0 text-ink shadow-float ring-1 ring-line backdrop:bg-ink/45 backdrop:backdrop-blur-[2px] open:transition-[opacity,translate] open:duration-200 starting:open:translate-y-2 starting:open:opacity-0"
    >
      {request ? <Question key={request.id} request={request} /> : null}
    </dialog>
  );
}

function Question({ request }: { request: ConfirmRequest & { id: number } }) {
  const id = useId();
  const [typed, setTyped] = useState("");
  const danger = request.tone === "danger";
  const word = request.typeToConfirm;
  const ready = !word || typed.trim() === word;
  // Where the keyboard starts: the word to type, Cancel for danger, else OK.
  const start = word ? "word" : danger ? "cancel" : "confirm";

  return (
    <form
      method="dialog"
      className="p-6 sm:p-7"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) answerConfirm(true);
      }}
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden
          className={`grid size-10 shrink-0 place-items-center rounded-full ${
            danger ? "bg-danger/10 text-danger" : "bg-accent-soft text-accent"
          }`}
        >
          {danger ? (
            <TriangleAlert className="size-5" />
          ) : (
            <CircleAlert className="size-5" />
          )}
        </span>
        <div className="min-w-0 flex-1 pt-1.5">
          <h2
            id={`confirm-${request.id}-title`}
            className="text-lg leading-snug font-medium tracking-tight"
          >
            {request.title}
          </h2>
          {request.body ? (
            <div
              id={`confirm-${request.id}-body`}
              className="mt-2 text-sm leading-6 text-pretty text-ink-muted"
            >
              {request.body}
            </div>
          ) : null}
        </div>
      </div>

      {word ? (
        <label htmlFor={`${id}-word`} className="mt-5 block text-sm">
          Type <span className="font-mono font-medium text-ink">{word}</span> to
          confirm
          <input
            data-autofocus={start === "word" || undefined}
            id={`${id}-word`}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            className={`${inputClass} mt-1.5 h-11 font-mono`}
          />
        </label>
      ) : null}

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          data-autofocus={start === "cancel" || undefined}
          type="button"
          className={btn.secondary}
          onClick={() => answerConfirm(false)}
        >
          {request.cancelLabel ?? "Cancel"}
        </button>
        <button
          data-autofocus={start === "confirm" || undefined}
          type="submit"
          disabled={!ready}
          className={danger ? btn.danger : btn.primary}
        >
          {request.confirmLabel}
        </button>
      </div>
    </form>
  );
}
