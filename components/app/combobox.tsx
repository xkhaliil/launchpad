"use client";

import { Check, LoaderCircle } from "lucide-react";
import { type ReactNode, useEffect, useId, useState } from "react";
import { inputClass } from "./ui";

/*
 * A text field with a list of suggestions under it (the WAI-ARIA combobox
 * pattern): typing filters, the arrow keys move, Enter picks, Escape
 * closes. What is typed is always kept, so a suggestion is never forced.
 */

export type ComboOption = {
  value: string;
  /** Small text on the right, such as a group. */
  detail?: string;
  icon?: ReactNode;
};

/** The typed start of `text` in bold. */
function Highlight({ text, typed }: { text: string; typed: string }) {
  const start = typed.trim();
  if (!start || !text.toLowerCase().startsWith(start.toLowerCase())) {
    return <>{text}</>;
  }
  return (
    <>
      <span className="font-semibold">{text.slice(0, start.length)}</span>
      {text.slice(start.length)}
    </>
  );
}

export function Combobox({
  label,
  hint,
  value,
  onChange,
  onPick,
  options,
  loading = false,
  empty,
  footer,
  placeholder,
  autoComplete = "off",
  type = "text",
  className = "",
  autoHighlight = false,
}: {
  label: string;
  hint?: ReactNode;
  value: string;
  /** Every keystroke. */
  onChange: (value: string) => void;
  /** A suggestion was chosen; onChange gets it when this is not given. */
  onPick?: (value: string) => void;
  options: ComboOption[];
  loading?: boolean;
  /** Shown when something is typed and nothing matches. */
  empty?: ReactNode;
  /** Shown under the suggestions (a data credit, say). */
  footer?: ReactNode;
  placeholder?: string;
  autoComplete?: string;
  type?: string;
  className?: string;
  /**
   * The first suggestion is highlighted as soon as something is typed, so
   * Enter takes it. For fields that add from a list, not for free text.
   */
  autoHighlight?: boolean;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const current =
    active >= 0 && active < options.length
      ? active
      : autoHighlight && options.length > 0 && value.trim()
        ? 0
        : -1;
  const showEmpty = Boolean(empty) && value.trim().length > 1 && !loading;
  const shown = open && (options.length > 0 || loading || showEmpty);

  // Keep the highlighted suggestion in view when the arrow keys move.
  useEffect(() => {
    if (current >= 0) {
      document
        .getElementById(`${id}-option-${current}`)
        ?.scrollIntoView({ block: "nearest" });
    }
  }, [current, id]);

  const pick = (option: ComboOption) => {
    (onPick ?? onChange)(option.value);
    setOpen(false);
    setActive(-1);
  };

  return (
    <div className={`relative ${className}`}>
      <label
        htmlFor={`${id}-input`}
        className="flex items-baseline justify-between gap-3 text-sm font-medium"
      >
        {label}
        {hint ? (
          <span className="text-xs font-normal text-ink-muted">{hint}</span>
        ) : null}
      </label>
      <input
        id={`${id}-input`}
        type={type}
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          shown && current >= 0 ? `${id}-option-${current}` : undefined
        }
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
            setActive(Math.min(options.length - 1, current + 1));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive(Math.max(-1, current - 1));
          } else if (event.key === "Enter" && shown && current >= 0) {
            event.preventDefault();
            pick(options[current]);
          } else if (event.key === "Escape" && shown) {
            event.preventDefault();
            setOpen(false);
          }
        }}
        className={`${inputClass} mt-1.5 h-11`}
      />
      {shown ? (
        <div
          // Clicking inside must not blur the field first.
          onMouseDown={(event) => event.preventDefault()}
          className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-line bg-surface shadow-float"
        >
          <ul
            id={listId}
            role="listbox"
            aria-label={label}
            className="max-h-72 overflow-y-auto p-1"
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={index === current}
                onClick={() => pick(option)}
                onMouseMove={() => index !== current && setActive(index)}
                className={`flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[15px] ${
                  index === current ? "bg-ink/6" : ""
                }`}
              >
                {option.icon ? (
                  <span aria-hidden className="shrink-0 text-ink/45">
                    {option.icon}
                  </span>
                ) : null}
                <span className="min-w-0 flex-1">
                  <Highlight text={option.value} typed={value} />
                </span>
                {option.detail ? (
                  <span className="shrink-0 text-xs text-ink-muted">
                    {option.detail}
                  </span>
                ) : null}
                {option.value === value ? (
                  <Check
                    aria-hidden
                    className="size-4 shrink-0 text-accent"
                    strokeWidth={2.25}
                  />
                ) : null}
              </li>
            ))}
          </ul>
          {loading && options.length === 0 ? (
            <p className="flex items-center gap-2 px-4 py-3 text-sm text-ink-muted">
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
              Searching…
            </p>
          ) : null}
          {showEmpty && options.length === 0 ? (
            <p className="px-4 py-3 text-sm text-ink-muted">{empty}</p>
          ) : null}
          {footer ? (
            <p className="border-t border-line px-4 py-2 text-[11px] text-ink-muted">
              {footer}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
