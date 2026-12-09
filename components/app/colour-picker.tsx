"use client";

/* A row of preset colours, then a swatch that opens any colour. */

const swatch =
  "size-8 rounded-full ring-1 ring-ink/15 ring-offset-2 ring-offset-paper transition-shadow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

/** Preset colours, then any colour. */
export function ColourPicker({
  label,
  colours,
  value,
  onChange,
}: {
  label: string;
  colours: readonly string[];
  value: string | null;
  onChange: (colour: string) => void;
}) {
  const custom = value !== null && !colours.includes(value);
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex flex-wrap items-center gap-2"
    >
      {colours.map((colour) => (
        <button
          key={colour}
          type="button"
          role="radio"
          aria-checked={value === colour}
          aria-label={colour}
          title={colour}
          onClick={() => onChange(colour)}
          className={`${swatch} ${value === colour ? "ring-2 ring-ink" : ""}`}
          style={{ background: colour }}
        />
      ))}
      <label
        title="Any colour"
        className={`${swatch} relative grid cursor-pointer place-items-center overflow-hidden bg-[conic-gradient(from_90deg,#f87171,#fbbf24,#34d399,#60a5fa,#a78bfa,#f87171)] ${custom ? "ring-2 ring-ink" : ""}`}
        style={custom ? { background: value } : undefined}
      >
        <span className="sr-only">Any colour</span>
        <input
          type="color"
          value={value ?? "#c2410c"}
          onChange={(event) => onChange(event.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
    </div>
  );
}
