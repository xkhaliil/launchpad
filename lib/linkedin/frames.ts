import { alpha, readableOn, shade, tint } from "./colour";

/*
 * Frames for the profile photo, in the spirit of LinkedIn's own: drawn on
 * the edge of the circle LinkedIn shows, with an optional label. Our own
 * designs; LinkedIn can also add its #OpenToWork frame itself, so a student
 * should use one or the other.
 */

export type FrameStyle = "none" | "arc" | "ring" | "halo";

export type PhotoFrame = { style: FrameStyle; text: string; colour: string };

export const NO_FRAME: PhotoFrame = {
  style: "none",
  text: "#OPENTOWORK",
  colour: "#2e7d4f",
};

export const FRAME_STYLES: { id: FrameStyle; name: string }[] = [
  { id: "none", name: "None" },
  { id: "arc", name: "Label band" },
  { id: "ring", name: "Ring and label" },
  { id: "halo", name: "Halo" },
];

export const FRAME_LABELS = [
  "#OPENTOWORK",
  "#HIRING",
  "OPEN TO INTERNSHIPS",
  "GRADUATE",
];

export const FRAME_COLOURS = ["#2e7d4f", "#6d3fc4", "#1f3a5f", "#1a1613"];

export const FRAME_TEXT_MAX = 28;

/** Text along a circle, centred on `centre` (radians), read left to right. */
function curvedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  centre: number,
  spacing: number,
) {
  const widths = [...text].map((char) => ctx.measureText(char).width + spacing);
  const total = widths.reduce((sum, width) => sum + width, 0) - spacing;
  // Along the bottom, left to right is towards smaller angles.
  let angle = centre + total / radius / 2;
  [...text].forEach((char, index) => {
    const half = widths[index] / 2 / radius;
    const at = angle - (widths[index] - spacing) / 2 / radius;
    ctx.save();
    ctx.translate(cx + radius * Math.cos(at), cy + radius * Math.sin(at));
    ctx.rotate(at - Math.PI / 2);
    ctx.fillText(char, 0, 0);
    ctx.restore();
    angle -= half * 2;
  });
  return total / radius;
}

/** Draws `frame` on a `size` square photo. `family`: the CSS font list. */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  size: number,
  frame: PhotoFrame,
  family: string,
) {
  if (frame.style === "none") return;
  const cx = size / 2;
  const cy = size / 2;
  const outer = size / 2;
  const text = frame.text.trim().toUpperCase().slice(0, FRAME_TEXT_MAX);
  const ink = readableOn(frame.colour);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (frame.style === "halo") {
    const band = size * 0.05;
    const ring = ctx.createLinearGradient(0, 0, size, size);
    ring.addColorStop(0, tint(frame.colour, 0.35));
    ring.addColorStop(1, shade(frame.colour, 0.15));
    ctx.strokeStyle = ring;
    ctx.lineWidth = band;
    ctx.beginPath();
    ctx.arc(cx, cy, outer - band / 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (frame.style === "ring") {
    const band = size * 0.045;
    ctx.strokeStyle = frame.colour;
    ctx.lineWidth = band;
    ctx.beginPath();
    ctx.arc(cx, cy, outer - band / 2, 0, Math.PI * 2);
    ctx.stroke();
    if (text) {
      const fontSize = size * 0.05;
      ctx.font = `500 ${fontSize}px ${family}`;
      const width = Math.min(
        ctx.measureText(text).width + fontSize * 2.2,
        size * 0.8,
      );
      const height = fontSize * 2.1;
      const y = size - band - height * 0.55;
      ctx.fillStyle = frame.colour;
      ctx.beginPath();
      ctx.roundRect(cx - width / 2, y - height / 2, width, height, height / 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = size * 0.008;
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.fillText(text, cx, y + fontSize * 0.06, width - fontSize * 1.4);
    }
  }

  if (frame.style === "arc") {
    const band = size * 0.13;
    const radius = outer - band / 2;
    const fontSize = band * 0.42;
    ctx.font = `500 ${fontSize}px ${family}`;
    const spacing = fontSize * 0.12;
    // The band covers the label, plus a little, around the lower left.
    const textArc = text
      ? ([...text].reduce(
          (sum, char) => sum + ctx.measureText(char).width + spacing,
          0,
        ) -
          spacing) /
        radius
      : Math.PI / 3;
    const centre = Math.PI * 0.7;
    const span = Math.min(Math.PI * 1.3, textArc + 0.55);
    const start = centre - span / 2;
    const end = centre + span / 2;
    // Solid under the label, fading out at both ends.
    const fade = Math.min(0.35, span * 0.22);
    const gradient = ctx.createConicGradient(start - fade, cx, cy);
    const turn = Math.PI * 2;
    gradient.addColorStop(0, alpha(frame.colour, 0));
    gradient.addColorStop(fade / turn, alpha(frame.colour, 1));
    gradient.addColorStop((span + fade) / turn, alpha(frame.colour, 1));
    gradient.addColorStop(
      Math.min(1, (span + fade * 2) / turn),
      alpha(frame.colour, 0),
    );
    ctx.strokeStyle = gradient;
    ctx.lineWidth = band;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, start - fade, end + fade);
    ctx.stroke();
    // A fine ring all round, so the band reads as part of a frame.
    ctx.strokeStyle = alpha(frame.colour, 0.9);
    ctx.lineWidth = size * 0.012;
    ctx.beginPath();
    ctx.arc(cx, cy, outer - size * 0.006, 0, Math.PI * 2);
    ctx.stroke();
    if (text) {
      ctx.fillStyle = ink;
      curvedText(ctx, text, cx, cy, radius, centre, spacing);
    }
  }
  ctx.restore();
}
