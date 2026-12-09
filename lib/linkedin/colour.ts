/*
 * Colour helpers for the banner and photo tools: every design derives its
 * palette from the one colour the student picks.
 */

type Rgb = [number, number, number];

export function toRgb(hex: string): Rgb {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) || 0) as Rgb;
}

export function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b]
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** `a` moved towards `b` by `amount` (0: a, 1: b). */
export function mix(a: string, b: string, amount: number): string {
  const from = toRgb(a);
  const to = toRgb(b);
  return toHex(from.map((v, i) => v + (to[i] - v) * amount) as Rgb);
}

export const tint = (hex: string, amount: number) =>
  mix(hex, "#ffffff", amount);
export const shade = (hex: string, amount: number) =>
  mix(hex, "#000000", amount);

/** `hex` with an alpha, for canvas styles. */
export function alpha(hex: string, value: number): string {
  const [r, g, b] = toRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${value})`;
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Ink or white, whichever reads better on `background`. */
export function readableOn(background: string): string {
  return contrast(background, "#ffffff") >= contrast(background, "#1a1613")
    ? "#ffffff"
    : "#1a1613";
}
