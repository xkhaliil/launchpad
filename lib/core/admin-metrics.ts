/*
 * Small pure helpers for the admin panel (app/admin): day-by-day series,
 * score buckets, relative times, browser names and safe CSV.
 */

const DAY = 86_400_000;

/** "YYYY-MM-DD" in UTC, the day the database groups by. */
export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * One entry per day for the last `days` days up to `now` (UTC), with the
 * days nothing happened at 0.
 */
export function fillDays(
  rows: { day: Date | string; count: number }[],
  days: number,
  now: Date,
): { day: string; count: number }[] {
  const counts = new Map(
    rows.map((row) => [
      typeof row.day === "string" ? row.day.slice(0, 10) : dayKey(row.day),
      row.count,
    ]),
  );
  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  return Array.from({ length: days }, (_, index) => {
    const day = dayKey(new Date(today - (days - 1 - index) * DAY));
    return { day, count: counts.get(day) ?? 0 };
  });
}

export const SCORE_BUCKETS = [
  { label: "0–19", min: 0, max: 19 },
  { label: "20–39", min: 20, max: 39 },
  { label: "40–59", min: 40, max: 59 },
  { label: "60–79", min: 60, max: 79 },
  { label: "80–100", min: 80, max: 100 },
] as const;

/** How many readiness scores fall in each fifth of 0–100. */
export function bucketScores(scores: number[]) {
  return SCORE_BUCKETS.map((bucket) => ({
    label: bucket.label,
    count: scores.filter((score) => score >= bucket.min && score <= bucket.max)
      .length,
  }));
}

/** A whole percentage, 0 when there is nothing to divide by. */
export function percent(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

/** The change against the period before, as a signed whole percentage. */
export function change(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

/** "just now", "5 min ago", "3 h ago", "yesterday", "4 days ago", "12 Nov". */
export function relativeTime(date: Date | string | null, now: Date): string {
  if (!date) return "Never";
  const then = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.round((now.getTime() - then.getTime()) / 1000);
  if (seconds < 0) {
    return then.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return then.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(then.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

/** "Chrome on Windows", from a user-agent string. */
export function describeBrowser(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  const browser = ua.includes("edg/")
    ? "Edge"
    : ua.includes("opr/") || ua.includes("opera")
      ? "Opera"
      : ua.includes("firefox/")
        ? "Firefox"
        : ua.includes("chrome/") || ua.includes("crios/")
          ? "Chrome"
          : ua.includes("safari/")
            ? "Safari"
            : ua.includes("curl/")
              ? "curl"
              : "Unknown browser";
  const system = ua.includes("windows")
    ? "Windows"
    : ua.includes("iphone") || ua.includes("ipad")
      ? "iOS"
      : ua.includes("android")
        ? "Android"
        : ua.includes("mac os")
          ? "macOS"
          : ua.includes("linux")
            ? "Linux"
            : "";
  return system ? `${browser} on ${system}` : browser;
}

/** Bytes as "512 KB", "3.4 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}

/**
 * Rows as CSV. Cells are quoted when needed, and a cell that a spreadsheet
 * would run as a formula (=, +, -, @) is prefixed with a quote mark.
 */
export function toCsv(rows: (string | number | boolean | null)[][]): string {
  const cell = (value: string | number | boolean | null) => {
    let text = value === null ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
