"use client";

import {
  findCliches,
  findPlaceholders,
  WORD_LIMIT,
  wordCount,
} from "@/lib/core/cover-letter";
import { STATUS_LABEL } from "@/lib/core/applications";
import { extractKeywords } from "@/lib/core/keywords";
import type { ApplicationStatus } from "@/lib/state/types";
import { CopyButton } from "../copy-button";
import { Badge, Disclosure, inputClass, type Tone } from "../ui";

/* Small pieces of the Applications screen. */

export const STATUS_TONE: Record<ApplicationStatus, Tone> = {
  saved: "neutral",
  applied: "dark",
  interview: "warning",
  offer: "success",
  rejected: "danger",
};

/** The dot colour per status, for lists and the board. */
export const STATUS_DOT: Record<ApplicationStatus, string> = {
  saved: "bg-ink/25",
  applied: "bg-ink",
  interview: "bg-accent",
  offer: "bg-success",
  rejected: "bg-danger/60",
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

/** A letter you can edit, with its checks as small counts underneath. */
export function LetterEditor({
  value,
  onChange,
  busy,
}: {
  value: string;
  onChange: (value: string) => void;
  busy: boolean;
}) {
  const words = wordCount(value);
  const cliches = findCliches(value);
  const placeholders = findPlaceholders(value);

  return (
    <div>
      <label htmlFor="letter" className="sr-only">
        Cover letter
      </label>
      <textarea
        id="letter"
        rows={14}
        className={`${inputClass} py-3 leading-7 ${busy ? "opacity-50" : ""}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge tone={words > WORD_LIMIT ? "danger" : "neutral"}>
          {words}/{WORD_LIMIT} words
        </Badge>
        <Badge tone={placeholders.length ? "warning" : "success"}>
          {placeholders.length
            ? `${placeholders.length} [ADD] to fill`
            : "Nothing to fill"}
        </Badge>
        <Badge tone={cliches.length ? "warning" : "success"}>
          {cliches.length
            ? `${cliches.length} cliché${cliches.length === 1 ? "" : "s"}`
            : "No clichés"}
        </Badge>
        <span className="ml-auto">
          <CopyButton text={value} size="small" />
        </span>
      </div>
      {cliches.length > 0 ? (
        <Disclosure className="mt-2" summary="How to replace the clichés">
          <ul className="space-y-2 pl-6 text-sm">
            {cliches.map((cliche) => (
              <li key={cliche.phrase}>
                <span className="font-medium">“{cliche.phrase}”</span>
                <span className="text-ink-muted"> · {cliche.suggestion}</span>
              </li>
            ))}
          </ul>
        </Disclosure>
      ) : null}
    </div>
  );
}

/** The ad text with every recognised keyword highlighted. */
export function Highlighted({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\s+)/).map((part, index) => {
        const word = part.replace(/[.,;:!?()]+$/, "");
        const hit = word.length > 1 && extractKeywords(word).length > 0;
        return hit ? (
          <mark
            key={index}
            className="rounded bg-accent-soft px-0.5 text-accent-strong"
          >
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        );
      })}
    </>
  );
}

/** A 0–100 match as a number with a short bar. */
export function MatchMeter({ score }: { score: number | null }) {
  if (score === null) return null;
  const tone =
    score >= 70 ? "bg-success" : score >= 40 ? "bg-accent" : "bg-danger/70";
  return (
    <span
      className="flex items-center gap-2"
      title={`Job match ${score} of 100`}
    >
      <span
        aria-hidden
        className="hidden h-1.5 w-10 overflow-hidden rounded-full bg-ink/8 sm:block"
      >
        <span
          className={`block h-full rounded-full ${tone}`}
          style={{ width: `${score}%` }}
        />
      </span>
      <span className="w-7 text-right text-sm font-medium tabular-nums">
        {score}
        <span className="sr-only">% match</span>
      </span>
    </span>
  );
}
