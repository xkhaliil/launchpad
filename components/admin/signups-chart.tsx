"use client";

import { useEffect, useId, useRef, useState } from "react";

/*
 * New students per day: one bar a day, rounded at the top and standing on
 * the baseline, a 2px gap between bars, hairline gridlines, a tooltip on
 * hover or the arrow keys, and a table for screen readers.
 */

const HEIGHT = 180;
const AXIS = 24;
const LEFT = 28;

/** A round top for the axis: 4, 5, 10, 20, 25, 50… */
function niceMax(value: number): number {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  for (const factor of [1, 2, 2.5, 5, 10]) {
    if (factor * step >= value) return factor * step;
  }
  return 10 * step;
}

function dayLabel(day: string, long = false) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(long ? { weekday: "short" } : {}),
    timeZone: "UTC",
  });
}

export function SignupsChart({
  days,
}: {
  days: { day: string; count: number }[];
}) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setWidth(element.clientWidth || 640),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const max = niceMax(Math.max(...days.map((item) => item.count), 0));
  const plot = width - LEFT;
  const slot = plot / days.length;
  const gap = slot > 6 ? 2 : 1;
  const barWidth = Math.max(1, slot - gap);
  const y = (count: number) => HEIGHT - (count / max) * (HEIGHT - 8);
  const shown = active === null ? null : days[active];
  const ticks = [0, max / 2, max];
  // As many dates as fit (about 64px each), none crowding "Today".
  const labelEvery = Math.ceil(
    days.length / Math.max(2, Math.floor(plot / 64)),
  );
  const labelled = (index: number) =>
    index === days.length - 1 ||
    (index % labelEvery === 0 && days.length - 1 - index >= labelEvery * 0.75);

  const pick = (clientX: number) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return;
    const index = Math.floor((clientX - rect.left - LEFT) / slot);
    setActive(index >= 0 && index < days.length ? index : null);
  };

  return (
    <div
      ref={box}
      tabIndex={0}
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-table`}
      onPointerMove={(event) => pick(event.clientX)}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive(days.length - 1)}
      onBlur={() => setActive(null)}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const from = active ?? days.length - 1;
        const next = from + (event.key === "ArrowLeft" ? -1 : 1);
        setActive(Math.max(0, Math.min(days.length - 1, next)));
      }}
      className="relative rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <span id={`${id}-label`} className="sr-only">
        New students per day. Use the arrow keys to read each day.
      </span>
      <svg
        width={width}
        height={HEIGHT + AXIS}
        aria-hidden
        className="block overflow-visible"
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={LEFT}
              x2={width}
              y1={y(tick)}
              y2={y(tick)}
              stroke="var(--color-line)"
              strokeWidth={1}
            />
            <text
              x={LEFT - 8}
              y={y(tick)}
              dy="0.32em"
              textAnchor="end"
              className="fill-ink-muted text-[11px] tabular-nums"
            >
              {Number.isInteger(tick) ? tick : tick.toFixed(1)}
            </text>
          </g>
        ))}
        {days.map((item, index) => {
          const x = LEFT + index * slot + gap / 2;
          const top = y(item.count);
          const height = HEIGHT - top;
          const radius = Math.min(4, barWidth / 2, height);
          return item.count > 0 ? (
            <path
              key={item.day}
              d={`M${x},${HEIGHT} V${top + radius} Q${x},${top} ${x + radius},${top} H${x + barWidth - radius} Q${x + barWidth},${top} ${x + barWidth},${top + radius} V${HEIGHT} Z`}
              fill="var(--color-accent)"
              fillOpacity={active === null || active === index ? 1 : 0.45}
            />
          ) : null;
        })}
        {shown ? (
          <rect
            x={LEFT + (active as number) * slot}
            y={0}
            width={slot}
            height={HEIGHT}
            fill="var(--color-ink)"
            fillOpacity={0.04}
          />
        ) : null}
        {days.map((item, index) =>
          labelled(index) ? (
            <text
              key={item.day}
              x={LEFT + index * slot + slot / 2}
              y={HEIGHT + 17}
              textAnchor={
                index === 0
                  ? "start"
                  : index === days.length - 1
                    ? "end"
                    : "middle"
              }
              className="fill-ink-muted text-[11px]"
            >
              {index === days.length - 1 ? "Today" : dayLabel(item.day)}
            </text>
          ) : null,
        )}
      </svg>

      {shown ? (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 whitespace-nowrap text-paper shadow-lift"
          style={{
            left: Math.min(
              Math.max(LEFT + (active as number) * slot + slot / 2, 60),
              width - 60,
            ),
          }}
        >
          <p className="text-sm leading-tight font-medium">
            {shown.count} {shown.count === 1 ? "student" : "students"}
          </p>
          <p className="text-[11px] leading-tight text-paper/70">
            {dayLabel(shown.day, true)}
          </p>
        </div>
      ) : null}

      <table id={`${id}-table`} className="sr-only">
        <caption>New students per day</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">New students</th>
          </tr>
        </thead>
        <tbody>
          {days.map((item) => (
            <tr key={item.day}>
              <td>{dayLabel(item.day, true)}</td>
              <td>{item.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sr-only" aria-live="polite">
        {shown ? `${dayLabel(shown.day, true)}: ${shown.count}` : ""}
      </p>
    </div>
  );
}
