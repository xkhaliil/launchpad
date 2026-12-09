import { describe, expect, it } from "vitest";
import { BANNER_DESIGNS, handleOf, skillsOf } from "./banner";
import { contrast, mix, readableOn, tint } from "./colour";
import {
  applyLook,
  lookFor,
  NO_ADJUSTMENTS,
  PHOTO_FILTERS,
} from "./photo-look";
import { cropFor, cropOf, edge } from "./portrait";
import { fitLines, type Measure, truncate, wrap } from "./text";

/** A fake canvas: every character is half as wide as the font size. */
function measure(): Measure {
  const ctx = {
    font: "400 20px sans",
    measureText(text: string) {
      const size = Number(/(\d+)px/.exec(ctx.font)?.[1] ?? 20);
      return { width: text.length * size * 0.5 };
    },
  };
  return ctx;
}

describe("banner colours", () => {
  it("mixes and tints", () => {
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(tint("#c2410c", 1)).toBe("#ffffff");
  });

  it("picks readable text on any colour", () => {
    expect(readableOn("#1a1613")).toBe("#ffffff");
    expect(readableOn("#fbf8f3")).toBe("#1a1613");
    for (const colour of ["#c2410c", "#1d4ed8", "#047857", "#7c3aed"]) {
      expect(contrast(colour, readableOn(colour))).toBeGreaterThan(4.4);
    }
  });
});

describe("fitting text", () => {
  it("wraps words to a width", () => {
    const ctx = measure();
    ctx.font = "400 20px sans";
    expect(wrap(ctx, "one two three four", 100)).toEqual([
      "one two",
      "three four",
    ]);
  });

  it("shrinks a long headline before cutting it", () => {
    const ctx = measure();
    const short = fitLines(ctx, "Backend developer", {
      family: "sans",
      weight: 500,
      maxWidth: 600,
      maxSize: 64,
      minSize: 34,
      maxLines: 2,
    });
    expect(short).toEqual({ size: 64, lines: ["Backend developer"] });

    const long = fitLines(ctx, "word ".repeat(60), {
      family: "sans",
      weight: 500,
      maxWidth: 600,
      maxSize: 64,
      minSize: 34,
      maxLines: 2,
    });
    expect(long.size).toBe(34);
    expect(long.lines).toHaveLength(2);
    expect(long.lines[1].endsWith("…")).toBe(true);
    for (const line of long.lines) {
      expect(ctx.measureText(line).width).toBeLessThanOrEqual(600);
    }
  });

  it("truncates with an ellipsis", () => {
    const ctx = measure();
    ctx.font = "400 20px sans";
    expect(truncate(ctx, "abcdefghij", 60)).toBe("abcde…");
    expect(truncate(ctx, "abc", 60)).toBe("abc");
  });
});

describe("banner content", () => {
  it("reads skills from the second line", () => {
    expect(skillsOf("Go · Python, SQL | Docker")).toEqual([
      "Go",
      "Python",
      "SQL",
      "Docker",
    ]);
  });

  it("makes a code name from the first name", () => {
    expect(handleOf("Zoé Martin")).toBe("zoe");
    expect(handleOf("  ")).toBe("me");
    expect(handleOf("123")).toBe("me");
  });

  it("keeps the three original designs first, in order", () => {
    expect(BANNER_DESIGNS.slice(0, 3).map((design) => design.name)).toEqual([
      "Soft gradient",
      "Midnight",
      "Bold shapes",
    ]);
  });
});

describe("photo framing", () => {
  const face = { x: 400, y: 200, width: 200, height: 200 };

  it("frames the head like a studio portrait", () => {
    const crop = cropFor(face, 1000, 1400);
    expect(crop.width).toBe(540);
    expect(crop.width).toBe(crop.height);
    // Centred on the face, which sits a little above the middle.
    expect(crop.x + crop.width / 2).toBe(500);
    const faceCentre = (300 - crop.y) / crop.height;
    expect(faceCentre).toBeCloseTo(0.43, 5);
  });

  it("goes closer or wider with the zoom", () => {
    expect(cropFor(face, 1000, 1400, 2).width).toBe(270);
    expect(cropFor(face, 1000, 1400, 0.5).width).toBe(1080);
  });

  it("centres the top of the picture when there is no face", () => {
    expect(cropFor(null, 1000, 1400)).toEqual({
      x: 0,
      y: 0,
      width: 1000,
      height: 1000,
    });
  });

  it("crops around the face, closer with zoom, at the chosen angle", () => {
    const portrait = { face, original: { width: 1000, height: 1400 } };
    const still = { centre: null, zoom: 1, turn: 0, straighten: 0 };
    const framed = cropOf(portrait, still);
    expect(framed.side).toBe(540);
    expect(framed.x).toBe(500);
    expect(cropOf(portrait, { ...still, zoom: 2 }).side).toBe(270);
    // Closer or wider, the face stays 43% from the top.
    for (const zoom of [0.6, 1, 1.5, 3]) {
      const crop = cropOf(portrait, { ...still, zoom });
      const top = crop.y - crop.side / 2;
      expect((300 - top) / crop.side).toBeCloseTo(0.43, 5);
    }
    expect(
      cropOf(portrait, { ...still, turn: 1, straighten: 10 }).angle,
    ).toBeCloseTo((100 * Math.PI) / 180, 5);
    // A crop moved by hand keeps its middle on the picture.
    expect(
      cropOf(portrait, { ...still, centre: { x: -50, y: 5000 } }),
    ).toMatchObject({ x: 0, y: 1400 });
  });

  it("softens the cut-out edge", () => {
    expect(edge(0)).toBe(0);
    expect(edge(1)).toBe(1);
    expect(edge(0.5)).toBeCloseTo(0.5, 5);
  });
});

describe("photo look", () => {
  /** A 3 × 3 picture of one colour. */
  const picture = (r: number, g: number, b: number) =>
    new Uint8ClampedArray(
      Array.from({ length: 9 }, () => [r, g, b, 255]).flat(),
    );

  it("leaves the picture alone when nothing is set", () => {
    const pixels = picture(120, 80, 40);
    applyLook(pixels, 3, 3, lookFor("original", NO_ADJUSTMENTS), 0);
    expect([...pixels.slice(0, 4)]).toEqual([120, 80, 40, 255]);
  });

  it("brightens, and turns grey in Mono", () => {
    const bright = picture(100, 100, 100);
    applyLook(
      bright,
      3,
      3,
      lookFor("original", { ...NO_ADJUSTMENTS, brightness: 50 }),
      0,
    );
    expect(bright[0]).toBeGreaterThan(130);

    const mono = picture(200, 60, 30);
    applyLook(mono, 3, 3, lookFor("mono", NO_ADJUSTMENTS), 0);
    expect(mono[0]).toBe(mono[1]);
    expect(mono[1]).toBe(mono[2]);
  });

  it("darkens the corners with the vignette, not the middle", () => {
    const pixels = picture(200, 200, 200);
    applyLook(pixels, 3, 3, lookFor("original", NO_ADJUSTMENTS), 100);
    const corner = pixels[0];
    const middle = pixels[4 * 4];
    expect(middle).toBe(200);
    expect(corner).toBeLessThan(middle);
  });

  it("adds the student's adjustments to a filter", () => {
    const studio = PHOTO_FILTERS.find((filter) => filter.id === "studio");
    expect(studio).toBeDefined();
    expect(
      lookFor("studio", { ...NO_ADJUSTMENTS, contrast: 20 }).contrast,
    ).toBe(32);
    expect(
      lookFor("vivid", { ...NO_ADJUSTMENTS, saturation: 90 }).saturation,
    ).toBe(100);
  });
});
