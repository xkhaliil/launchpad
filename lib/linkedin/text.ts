/*
 * Fitting text into a box on a canvas: the student's headline can be three
 * words or thirty, and it must never run off the banner.
 */

/** The part of a canvas context that measuring needs (so tests can fake it). */
export type Measure = {
  font: string;
  measureText(text: string): { width: number };
};

export function cssFont(weight: number, size: number, family: string) {
  return `${weight} ${size}px ${family}`;
}

/** Greedy word wrap at the context's current font. */
export function wrap(ctx: Measure, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Cuts `text` to `maxWidth`, ending with an ellipsis when it had to. */
export function truncate(ctx: Measure, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let end = text.length;
  while (end > 0 && ctx.measureText(`${text.slice(0, end)}…`).width > maxWidth)
    end -= 1;
  return `${text.slice(0, end).trimEnd()}…`;
}

/**
 * The largest size from `maxSize` down to `minSize` at which `text` wraps
 * into `maxLines` lines of `maxWidth`. At the smallest size the last line is
 * cut with an ellipsis rather than overflowing. Leaves `ctx.font` set.
 */
export function fitLines(
  ctx: Measure,
  text: string,
  {
    family,
    weight,
    maxWidth,
    maxSize,
    minSize,
    maxLines,
  }: {
    family: string;
    weight: number;
    maxWidth: number;
    maxSize: number;
    minSize: number;
    maxLines: number;
  },
): { size: number; lines: string[] } {
  for (let size = maxSize; size >= minSize; size -= 2) {
    ctx.font = cssFont(weight, size, family);
    const lines = wrap(ctx, text, maxWidth);
    const tooWide = lines.some(
      (line) => ctx.measureText(line).width > maxWidth,
    );
    if (lines.length <= maxLines && !tooWide) return { size, lines };
  }
  ctx.font = cssFont(weight, minSize, family);
  const lines = wrap(ctx, text, maxWidth);
  const kept = lines.slice(0, maxLines);
  const rest = lines.slice(maxLines - 1).join(" ");
  kept[kept.length - 1] = truncate(ctx, rest, maxWidth);
  return {
    size: minSize,
    lines: kept.map((line) => truncate(ctx, line, maxWidth)),
  };
}
