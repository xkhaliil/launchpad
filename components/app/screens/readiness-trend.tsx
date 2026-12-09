"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

/*
 * The readiness score over time. The score changes at given moments and
 * holds in between, so it is drawn as a step line, with a light wash under
 * it, hairline gridlines, the latest value labelled at its end, a crosshair
 * and tooltip on hover or the arrow keys, and a table for screen readers.
 */

export type TrendPoint = { at: number; score: number };

const HEIGHT = 164;
const AXIS = 24;
const PAD = { left: 30, right: 40, top: 14 };

/** Every recorded score, then the score now. */
export function trendPoints(
  history: { at: string; score: number }[],
  current: number,
  now: number,
): TrendPoint[] {
  return [
    ...history.map((item) => ({ at: Date.parse(item.at), score: item.score })),
    { at: now, score: current },
  ]
    .filter((point) => Number.isFinite(point.at))
    .sort((a, b) => a.at - b.at);
}

function sameDay(a: number, b: number) {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

function dayLabel(at: number, now: number) {
  if (sameDay(at, now)) return "Today";
  return new Date(at).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function momentLabel(at: number, now: number) {
  const time = new Date(at).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${dayLabel(at, now)}, ${time}`;
}

export function ReadinessTrend({
  history,
  current,
  now,
}: {
  history: { at: string; score: number }[];
  current: number;
  /** The time now (lib/state/clock.ts, so prerendering stays static). */
  now: number;
}) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  const points = useMemo(
    () => trendPoints(history, current, now),
    [history, current, now],
  );

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setWidth(element.clientWidth || 640),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const first = points[0];
  const last = points[points.length - 1];
  const span = Math.max(1, last.at - first.at);
  const plot = width - PAD.left - PAD.right;
  const single = points.length === 1;
  const x = (point: TrendPoint) =>
    single ? PAD.left + plot : PAD.left + ((point.at - first.at) / span) * plot;
  const y = (score: number) => PAD.top + (1 - score / 100) * (HEIGHT - PAD.top);

  // Step after: the score holds until the next change.
  const line = points
    .map((point, index) =>
      index === 0
        ? `M${x(point)},${y(point.score)}`
        : `H${x(point)} V${y(point.score)}`,
    )
    .join(" ");
  const area = `${line} V${HEIGHT} H${x(first)} Z`;
  const shown = active === null ? null : points[active];

  const nearest = (clientX: number) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return;
    const px = clientX - rect.left;
    let best = 0;
    points.forEach((point, index) => {
      if (Math.abs(x(point) - px) < Math.abs(x(points[best]) - px)) {
        best = index;
      }
    });
    setActive(best);
  };

  return (
    <div
      ref={box}
      data-chart="readiness"
      tabIndex={0}
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-table`}
      onPointerMove={(event) => nearest(event.clientX)}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive(points.length - 1)}
      onBlur={() => setActive(null)}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const from = active ?? points.length - 1;
        const step = event.key === "ArrowLeft" ? -1 : 1;
        setActive(Math.max(0, Math.min(points.length - 1, from + step)));
      }}
      className="relative rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <span id={`${id}-label`} className="sr-only">
        Readiness over time. Use the arrow keys to read each change.
      </span>
      <svg
        width={width}
        height={HEIGHT + AXIS}
        aria-hidden
        className="block overflow-visible"
      >
        {[0, 50, 100].map((value) => (
          <g key={value}>
            <line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={y(value)}
              y2={y(value)}
              stroke="var(--color-line)"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 8}
              y={y(value)}
              dy="0.32em"
              textAnchor="end"
              className="fill-ink-muted text-[11px] tabular-nums"
            >
              {value}
            </text>
          </g>
        ))}
        {!single ? (
          <>
            <path d={area} fill="var(--color-accent)" fillOpacity={0.1} />
            <path
              d={line}
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </>
        ) : null}
        {shown ? (
          <>
            <line
              x1={x(shown)}
              x2={x(shown)}
              y1={PAD.top}
              y2={HEIGHT}
              stroke="var(--color-ink)"
              strokeOpacity={0.3}
              strokeWidth={1}
            />
            <circle
              cx={x(shown)}
              cy={y(shown.score)}
              r={4.5}
              fill="var(--color-accent)"
              stroke="var(--color-surface)"
              strokeWidth={2}
            />
          </>
        ) : null}
        {/* The latest value, labelled at its end. */}
        <circle
          cx={x(last)}
          cy={y(last.score)}
          r={4.5}
          fill="var(--color-accent)"
          stroke="var(--color-surface)"
          strokeWidth={2}
        />
        <text
          x={x(last) + 10}
          y={y(last.score)}
          dy="0.32em"
          className="fill-ink text-[13px] font-medium"
        >
          {last.score}
        </text>
        {!single ? (
          <text
            x={x(first)}
            y={HEIGHT + 17}
            className="fill-ink-muted text-[11px]"
          >
            {dayLabel(first.at, now)}
          </text>
        ) : null}
        <text
          x={x(last)}
          y={HEIGHT + 17}
          textAnchor="end"
          className="fill-ink-muted text-[11px]"
        >
          Now
        </text>
      </svg>

      {shown ? (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 whitespace-nowrap text-paper shadow-lift"
          style={{ left: Math.min(Math.max(x(shown), 60), width - 60) }}
        >
          <p className="text-sm leading-tight font-medium">
            {shown.score} / 100
          </p>
          <p className="text-[11px] leading-tight text-paper/70">
            {shown === last ? "Now" : momentLabel(shown.at, now)}
          </p>
        </div>
      ) : null}

      {single ? (
        <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm text-ink-muted">
          Your score over time shows here as you work on it.
        </p>
      ) : null}

      <table id={`${id}-table`} className="sr-only">
        <caption>Readiness score at each change</caption>
        <thead>
          <tr>
            <th scope="col">When</th>
            <th scope="col">Score</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.at}>
              <td>{point === last ? "Now" : momentLabel(point.at, now)}</td>
              <td>{point.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sr-only" aria-live="polite">
        {shown
          ? `${shown === last ? "Now" : momentLabel(shown.at, now)}: ${shown.score}`
          : ""}
      </p>
    </div>
  );
}
