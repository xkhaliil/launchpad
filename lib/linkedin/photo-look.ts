/*
 * The look of the profile photo: a filter, the student's adjustments and a
 * vignette, applied to the pixels. Done by hand rather than with canvas
 * filters, so every browser gives the same result and it can be tested.
 */

export type Adjustments = {
  /** -100 to 100. */
  brightness: number;
  contrast: number;
  saturation: number;
  /** 0 to 100. */
  vignette: number;
};

export const NO_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  vignette: 0,
};

/** What a filter changes, on the same -100 to 100 scales. */
type Look = {
  brightness: number;
  contrast: number;
  saturation: number;
  /** Positive: warmer (more red, less blue). */
  warmth: number;
  /** Lifts the blacks, for a softer, printed feel. 0 to 100. */
  fade: number;
  /** 0 to 100. */
  sepia: number;
};

const NEUTRAL: Look = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  fade: 0,
  sepia: 0,
};

export const PHOTO_FILTERS = [
  { id: "original", name: "Original", look: {} },
  {
    id: "studio",
    name: "Studio",
    look: { brightness: 5, contrast: 12, saturation: -6 },
  },
  {
    id: "bright",
    name: "Bright",
    look: { brightness: 14, contrast: 6, saturation: 6 },
  },
  {
    id: "warm",
    name: "Warm",
    look: { warmth: 22, saturation: 8, brightness: 3 },
  },
  { id: "cool", name: "Cool", look: { warmth: -20, contrast: 6 } },
  { id: "vivid", name: "Vivid", look: { saturation: 32, contrast: 14 } },
  {
    id: "mono",
    name: "Mono",
    look: { saturation: -100, contrast: 16, brightness: 2 },
  },
  {
    id: "classic",
    name: "Classic",
    look: { sepia: 38, fade: 16, contrast: -4 },
  },
] as const satisfies readonly {
  id: string;
  name: string;
  look: Partial<Look>;
}[];

export type FilterId = (typeof PHOTO_FILTERS)[number]["id"];

/** The filter, then the student's adjustments on top. */
export function lookFor(filter: FilterId, adjust: Adjustments): Look {
  const base: Look = {
    ...NEUTRAL,
    ...(PHOTO_FILTERS.find((item) => item.id === filter)?.look ?? {}),
  };
  const clamp = (value: number) => Math.max(-100, Math.min(100, value));
  return {
    ...base,
    brightness: clamp(base.brightness + adjust.brightness),
    contrast: clamp(base.contrast + adjust.contrast),
    saturation: clamp(base.saturation + adjust.saturation),
  };
}

export function isNeutral(look: Look, vignette: number): boolean {
  return vignette === 0 && Object.values(look).every((value) => value === 0);
}

/** 0 → 0 and 1 → 1 with a soft curve between `low` and `high`. */
function smooth(low: number, high: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

/**
 * Applies `look` and `vignette` to RGBA `pixels` (in place). The vignette
 * darkens towards the edge of the circle LinkedIn shows.
 */
export function applyLook(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  look: Look,
  vignette: number,
) {
  if (isNeutral(look, vignette)) return;
  // Brightness and contrast are the same for every channel: a lookup table.
  const table = new Float32Array(256);
  const contrast = 1 + look.contrast / 100;
  const lift = (look.brightness / 100) * 90;
  const fade = (look.fade / 100) * 0.35;
  for (let v = 0; v < 256; v += 1) {
    let c = (v - 128) * contrast + 128 + lift;
    c = c * (1 - fade) + 255 * fade * 0.32;
    table[v] = c;
  }
  const saturation = 1 + look.saturation / 100;
  const warmth = (look.warmth / 100) * 38;
  const sepia = look.sepia / 100;
  const darken = (vignette / 100) * 0.62;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) / 2;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      let r = table[pixels[i]];
      let g = table[pixels[i + 1]];
      let b = table[pixels[i + 2]];
      if (saturation !== 1) {
        const grey = 0.299 * r + 0.587 * g + 0.114 * b;
        r = grey + (r - grey) * saturation;
        g = grey + (g - grey) * saturation;
        b = grey + (b - grey) * saturation;
      }
      if (warmth !== 0) {
        r += warmth;
        g += warmth * 0.25;
        b -= warmth;
      }
      if (sepia > 0) {
        const sr = 0.393 * r + 0.769 * g + 0.189 * b;
        const sg = 0.349 * r + 0.686 * g + 0.168 * b;
        const sb = 0.272 * r + 0.534 * g + 0.131 * b;
        r += (sr - r) * sepia;
        g += (sg - g) * sepia;
        b += (sb - b) * sepia;
      }
      if (darken > 0) {
        const distance = Math.hypot(x - cx, y - cy) / radius;
        const factor = 1 - darken * smooth(0.45, 1.15, distance);
        r *= factor;
        g *= factor;
        b *= factor;
      }
      pixels[i] = r;
      pixels[i + 1] = g;
      pixels[i + 2] = b;
    }
  }
}
