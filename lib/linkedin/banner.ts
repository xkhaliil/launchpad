import { alpha, mix, readableOn, shade, tint } from "./colour";
import { cssFont, fitLines, truncate } from "./text";

/*
 * LinkedIn banners, drawn on a canvas at LinkedIn's size (1584 × 396). One
 * function draws both the preview and the download, so they always match.
 * Every design takes its palette from the student's colour, uses only what
 * the student wrote (headline, skills, link), and keeps text away from the
 * bottom left, where LinkedIn puts the round profile photo.
 */

export const BANNER_WIDTH = 1584;
export const BANNER_HEIGHT = 396;

/** Where LinkedIn's round profile photo covers the banner. */
export const PHOTO_ZONE = { x: 197, y: 356, r: 150 };

/** Text stays right of this line. */
const SAFE_LEFT = 480;
const RIGHT = BANNER_WIDTH - 96;
const W = BANNER_WIDTH;
const H = BANNER_HEIGHT;
const INK = "#1a1613";

/** In the order stored (linkedin_studio.banner_style); add new ones last. */
export const BANNER_DESIGNS = [
  { name: "Soft gradient", note: "Light and calm" },
  { name: "Midnight", note: "Dark, with a glow" },
  { name: "Bold shapes", note: "Your colour, full bleed" },
  { name: "Code", note: "For developers" },
  { name: "Blueprint", note: "A technical grid" },
  { name: "Minimal", note: "Paper and one line" },
  { name: "Skill stack", note: "Your skills up front" },
  { name: "Contour", note: "Flowing lines" },
] as const;

export type BannerContent = {
  headline: string;
  /** The second line: usually the top skills. */
  detail: string;
  link: string;
  /** "ada" in the code design's `const ada = {`. */
  handle: string;
  /** For the minimal design's monogram. */
  initials: string;
};

/** CSS font-family lists, as the page loaded them. */
export type BannerFonts = { sans: string; mono: string };

type Draw = {
  ctx: CanvasRenderingContext2D;
  content: BannerContent;
  colour: string;
  fonts: BannerFonts;
};

/** "Go · Python, SQL" → ["Go", "Python", "SQL"]. */
export function skillsOf(detail: string): string[] {
  return detail
    .split(/[·•,|/]/)
    .map((skill) => skill.trim())
    .filter(Boolean)
    .slice(0, 6);
}

/** "Ada Lovelace" → "ada", for code. */
export function handleOf(name: string): string {
  const first = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/\s+/)[0]
    ?.toLowerCase()
    .replace(/[^a-z0-9_]/g, "");
  return first && /^[a-z_]/.test(first) ? first : "me";
}

/** Draws `design` at 1584 × 396 (scale the context first for other sizes). */
export function drawBanner(
  ctx: CanvasRenderingContext2D,
  design: number,
  content: BannerContent,
  colour: string,
  fonts: BannerFonts,
) {
  ctx.save();
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  (DESIGNS[design] ?? DESIGNS[0])({ ctx, content, colour, fonts });
  ctx.restore();
}

/* ------------------------------------------------------------ helpers --- */

function fill(ctx: CanvasRenderingContext2D, style: string | CanvasGradient) {
  ctx.fillStyle = style;
  ctx.fillRect(0, 0, W, H);
}

/** A soft round glow. */
function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  colour: string,
  opacity: number,
) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, alpha(colour, opacity));
  gradient.addColorStop(1, alpha(colour, 0));
  fill(ctx, gradient);
}

/** A small ↗ drawn with lines (the fonts have no arrow glyph). */
function arrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colour: string,
) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2, size / 8);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + size, y - size);
  ctx.moveTo(x + size * 0.35, y - size);
  ctx.lineTo(x + size, y - size);
  ctx.lineTo(x + size, y - size * 0.35);
  ctx.stroke();
  ctx.restore();
}

type Block = {
  x: number;
  align: "left" | "right";
  maxWidth: number;
  centerY: number;
  ink: string;
  muted: string;
  linkColour: string;
  headlineMax?: number;
  linkFont?: "sans" | "mono";
};

/** Headline (up to two lines), detail and link, centred on `centerY`. */
function textBlock(
  { ctx, content, fonts }: Draw,
  {
    x,
    align,
    maxWidth,
    centerY,
    ink,
    muted,
    linkColour,
    headlineMax = 64,
    linkFont = "sans",
  }: Block,
) {
  const head = fitLines(ctx, content.headline.trim() || " ", {
    family: fonts.sans,
    weight: 500,
    maxWidth,
    maxSize: headlineMax,
    minSize: 34,
    maxLines: 2,
  });
  const headFont = ctx.font;
  const lineHeight = Math.round(head.size * 1.12);
  const detail = content.detail.trim();
  const link = content.link.trim();
  const detailSize = 28;
  const linkSize = 22;
  const height =
    head.size +
    lineHeight * (head.lines.length - 1) +
    (detail ? 22 + detailSize : 0) +
    (link ? 30 + linkSize : 0);
  let y = centerY - height / 2 + head.size;

  ctx.textAlign = align;
  ctx.fillStyle = ink;
  ctx.font = headFont;
  for (const line of head.lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  y += -lineHeight + 22 + detailSize;
  if (detail) {
    ctx.font = cssFont(400, detailSize, fonts.sans);
    ctx.fillStyle = muted;
    ctx.fillText(truncate(ctx, detail, maxWidth), x, y);
    y += 30 + linkSize;
  } else {
    y += 30 + linkSize - (22 + detailSize);
  }
  if (link) {
    const family = linkFont === "mono" ? fonts.mono : fonts.sans;
    ctx.font = cssFont(linkFont === "mono" ? 400 : 500, linkSize, family);
    ctx.fillStyle = linkColour;
    const text = truncate(ctx, link, maxWidth - 30);
    const width = ctx.measureText(text).width;
    const textX = align === "right" ? x : x + 28;
    ctx.fillText(text, textX, y);
    const arrowX = align === "right" ? x - width - 26 : x;
    arrow(ctx, arrowX, y - 3, 14, linkColour);
  }
  ctx.textAlign = "left";
}

/* ------------------------------------------------------------ designs --- */

function softGradient(draw: Draw) {
  const { ctx, colour } = draw;
  fill(ctx, tint(colour, 0.9));
  glow(ctx, 1290, 30, 480, tint(colour, 0.45), 0.85);
  glow(ctx, 840, 450, 430, mix(colour, "#ffd3dc", 0.7), 0.7);
  glow(ctx, 240, -80, 420, mix(colour, "#ffe6ad", 0.75), 0.8);
  textBlock(draw, {
    x: RIGHT,
    align: "right",
    maxWidth: 880,
    centerY: H / 2,
    ink: INK,
    muted: alpha(INK, 0.68),
    linkColour: shade(colour, 0.25),
  });
}

function midnight(draw: Draw) {
  const { ctx, colour } = draw;
  const base = ctx.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, "#0b0a09");
  base.addColorStop(1, "#191512");
  fill(ctx, base);
  // A dot grid that fades out towards the photo.
  for (let x = 15; x < W; x += 30) {
    for (let y = 15; y < H; y += 30) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.13 * x) / W})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  glow(ctx, W - 150, -30, 560, colour, 0.6);
  glow(ctx, 980, 480, 380, colour, 0.22);
  textBlock(draw, {
    x: RIGHT,
    align: "right",
    maxWidth: 880,
    centerY: H / 2 + 6,
    ink: "#ffffff",
    muted: "rgba(255, 255, 255, 0.66)",
    linkColour: tint(colour, 0.45),
    linkFont: "mono",
  });
}

function boldShapes(draw: Draw) {
  const { ctx, colour } = draw;
  const ink = readableOn(colour);
  fill(ctx, colour);
  ctx.fillStyle = shade(colour, 0.22);
  ctx.beginPath();
  ctx.arc(W - 70, H + 50, 270, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = alpha(tint(colour, 0.4), 0.55);
  ctx.lineWidth = 36;
  ctx.beginPath();
  ctx.arc(W - 330, -20, 150, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = tint(colour, 0.6);
  ctx.beginPath();
  ctx.arc(W - 285, 262, 34, 0, Math.PI * 2);
  ctx.fill();
  // Fine stripes above where the photo sits.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 420, 170);
  ctx.clip();
  ctx.strokeStyle = alpha(ink, 0.14);
  ctx.lineWidth = 3;
  for (let i = -200; i < 640; i += 26) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - 170, 170);
    ctx.stroke();
  }
  ctx.restore();
  textBlock(draw, {
    x: SAFE_LEFT + 30,
    align: "left",
    maxWidth: 640,
    centerY: H / 2,
    ink,
    muted: alpha(ink, 0.78),
    linkColour: ink,
  });
}

type Token = [text: string, colour: string];

function code(draw: Draw) {
  const { ctx, content, colour, fonts } = draw;
  fill(ctx, "#0e1116");
  glow(ctx, 300, 120, 420, colour, 0.16);
  // A large, quiet "</>" above the photo.
  ctx.font = cssFont(400, 120, fonts.mono);
  ctx.fillStyle = alpha(tint(colour, 0.3), 0.16);
  ctx.fillText("</>", 70, 150);

  const x0 = 560;
  const y0 = 44;
  const width = W - x0 - 64;
  const height = H - 88;
  ctx.fillStyle = "#161b22";
  ctx.strokeStyle = "#2b323c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x0, y0, width, height, 18);
  ctx.fill();
  ctx.stroke();
  ["#ff5f57", "#febc2e", "#28c840"].forEach((dot, index) => {
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(x0 + 30 + index * 24, y0 + 30, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.font = cssFont(400, 21, fonts.mono);
  ctx.fillStyle = "#8b949e";
  ctx.fillText("about.ts", x0 + 120, y0 + 37);

  const keyword = tint(colour, 0.45);
  const name = "#e6edf3";
  const property = "#79c0ff";
  const string = "#a5d6ff";
  const punct = "#9da7b3";
  const quote = (text: string) => `"${text.replace(/"/g, "'")}"`;
  const skills = skillsOf(content.detail);
  const lines: Token[][] = [
    [
      ["const ", keyword],
      [content.handle, name],
      [" = {", punct],
    ],
    [
      ["  role: ", property],
      [quote(content.headline.trim() || "Developer"), string],
      [",", punct],
    ],
  ];
  if (skills.length > 0) {
    lines.push([
      ["  stack: [", property],
      [skills.map(quote).join(", "), string],
      ["],", punct],
    ]);
  }
  if (content.link.trim()) {
    lines.push([
      ["  link: ", property],
      [quote(content.link.trim()), string],
      [",", punct],
    ]);
  }
  lines.push([["};", punct]]);

  const size = 27;
  const lineHeight = 42;
  const codeX = x0 + 70;
  const maxWidth = width - 100;
  ctx.font = cssFont(400, size, fonts.mono);
  let y = y0 + 64 + (height - 64 - lines.length * lineHeight) / 2 + size;
  lines.forEach((tokens, index) => {
    ctx.fillStyle = "#484f58";
    ctx.textAlign = "right";
    ctx.fillText(String(index + 1), x0 + 44, y);
    ctx.textAlign = "left";
    // The middle token (a string) gives way when the line is too long.
    const fixed = tokens
      .filter((_, i) => i !== 1)
      .reduce((sum, [text]) => sum + ctx.measureText(text).width, 0);
    let x = codeX;
    tokens.forEach(([text, tokenColour], i) => {
      const shown = i === 1 ? truncate(ctx, text, maxWidth - fixed) : text;
      ctx.fillStyle = tokenColour;
      ctx.fillText(shown, x, y);
      x += ctx.measureText(shown).width;
    });
    if (index === lines.length - 1) {
      ctx.fillStyle = alpha(keyword, 0.85);
      ctx.fillRect(x + 8, y - size + 2, 13, size + 4);
    }
    y += lineHeight;
  });
}

function blueprint(draw: Draw) {
  const { ctx, content, colour, fonts } = draw;
  const base = shade(colour, 0.62);
  fill(ctx, base);
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 24) {
    ctx.strokeStyle =
      x % 120 === 0 ? "rgba(255,255,255,0.13)" : "rgba(255,255,255,0.05)";
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 24) {
    ctx.strokeStyle =
      y % 120 === 0 ? "rgba(255,255,255,0.13)" : "rgba(255,255,255,0.05)";
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
    ctx.stroke();
  }
  // A target mark, top right.
  const line = alpha(tint(colour, 0.55), 0.6);
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W - 140, 104, 52, 0, Math.PI * 2);
  ctx.moveTo(W - 140 - 78, 104);
  ctx.lineTo(W - 140 + 78, 104);
  ctx.moveTo(W - 140, 104 - 78);
  ctx.lineTo(W - 140, 104 + 78);
  ctx.stroke();

  const labelX = 620;
  const valueX = 770;
  const maxWidth = W - valueX - 250;
  const head = fitLines(ctx, content.headline.trim() || " ", {
    family: fonts.sans,
    weight: 500,
    maxWidth,
    maxSize: 46,
    minSize: 30,
    maxLines: 2,
  });
  const headFont = ctx.font;
  const rows: { label: string; draw: (y: number) => number }[] = [
    {
      label: "ROLE",
      draw: (y) => {
        ctx.font = headFont;
        ctx.fillStyle = "#ffffff";
        head.lines.forEach((text, i) =>
          ctx.fillText(text, valueX, y + i * head.size * 1.12),
        );
        return head.size * 1.12 * (head.lines.length - 1);
      },
    },
  ];
  if (content.detail.trim()) {
    rows.push({
      label: "STACK",
      draw: (y) => {
        ctx.font = cssFont(400, 26, fonts.sans);
        ctx.fillStyle = "rgba(255,255,255,0.82)";
        ctx.fillText(truncate(ctx, content.detail.trim(), maxWidth), valueX, y);
        return 0;
      },
    });
  }
  if (content.link.trim()) {
    rows.push({
      label: "LINK",
      draw: (y) => {
        ctx.font = cssFont(400, 22, fonts.mono);
        ctx.fillStyle = tint(colour, 0.6);
        ctx.fillText(truncate(ctx, content.link.trim(), maxWidth), valueX, y);
        return 0;
      },
    });
  }
  const gap = 66;
  const extra = head.size * 1.12 * (head.lines.length - 1);
  let y = H / 2 - ((rows.length - 1) * gap + extra) / 2 + 10;
  rows.forEach((row, index) => {
    ctx.font = cssFont(400, 19, fonts.mono);
    ctx.fillStyle = tint(colour, 0.6);
    ctx.fillText(row.label, labelX, y - 4);
    const used = row.draw(y);
    if (index < rows.length - 1) {
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(labelX, y + used + 26);
      ctx.lineTo(W - 220, y + used + 26);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    y += gap + used;
  });
}

function minimal(draw: Draw) {
  const { ctx, content, colour, fonts } = draw;
  fill(ctx, "#fbf8f3");
  ctx.fillStyle = colour;
  ctx.fillRect(SAFE_LEFT + 40, 112, 6, H - 224);
  textBlock(draw, {
    x: SAFE_LEFT + 84,
    align: "left",
    maxWidth: 720,
    centerY: H / 2,
    ink: INK,
    muted: "#5f574f",
    linkColour: shade(colour, 0.1),
    headlineMax: 60,
  });
  if (content.initials) {
    const cx = W - 160;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, H / 2, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = cssFont(500, 46, fonts.sans);
    ctx.fillStyle = colour;
    ctx.textAlign = "center";
    ctx.fillText(content.initials, cx, H / 2 + 16);
    ctx.textAlign = "left";
  }
}

function skillStack(draw: Draw) {
  const { ctx, content, colour, fonts } = draw;
  fill(ctx, tint(colour, 0.93));
  glow(ctx, W - 60, H + 80, 420, tint(colour, 0.5), 0.6);
  glow(ctx, 260, -60, 360, tint(colour, 0.6), 0.5);
  const skills = skillsOf(content.detail);
  if (skills.length === 0) {
    textBlock(draw, {
      x: RIGHT,
      align: "right",
      maxWidth: 880,
      centerY: H / 2,
      ink: INK,
      muted: alpha(INK, 0.68),
      linkColour: shade(colour, 0.25),
    });
    return;
  }
  const maxWidth = 900;
  const head = fitLines(ctx, content.headline.trim() || " ", {
    family: fonts.sans,
    weight: 500,
    maxWidth,
    maxSize: 50,
    minSize: 32,
    maxLines: 1,
  });

  // Chips in right-aligned rows, at most two.
  ctx.font = cssFont(500, 25, fonts.sans);
  const chipHeight = 54;
  const padding = 26;
  const gap = 12;
  const rows: string[][] = [[]];
  let rowWidth = 0;
  for (const skill of skills) {
    const chip = ctx.measureText(skill).width + padding * 2;
    if (rowWidth + chip > maxWidth && rows[rows.length - 1].length > 0) {
      if (rows.length === 2) break;
      rows.push([]);
      rowWidth = 0;
    }
    rows[rows.length - 1].push(skill);
    rowWidth += chip + gap;
  }
  const link = content.link.trim();
  const total =
    head.size + 30 + rows.length * (chipHeight + gap) - gap + (link ? 52 : 0);
  let y = H / 2 - total / 2;

  ctx.font = cssFont(500, head.size, fonts.sans);
  ctx.fillStyle = INK;
  ctx.textAlign = "right";
  ctx.fillText(head.lines[0], RIGHT, y + head.size);
  ctx.textAlign = "left";
  y += head.size + 30;

  ctx.font = cssFont(500, 25, fonts.sans);
  let first = true;
  for (const row of rows) {
    const widths = row.map(
      (skill) => ctx.measureText(skill).width + padding * 2,
    );
    let x =
      RIGHT - (widths.reduce((a, b) => a + b, 0) + gap * (row.length - 1));
    row.forEach((skill, index) => {
      ctx.beginPath();
      ctx.roundRect(x, y, widths[index], chipHeight, chipHeight / 2);
      if (first) {
        ctx.fillStyle = colour;
        ctx.fill();
        ctx.fillStyle = readableOn(colour);
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = tint(colour, 0.55);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = shade(colour, 0.35);
      }
      ctx.fillText(skill, x + padding, y + chipHeight / 2 + 9);
      x += widths[index] + gap;
      first = false;
    });
    y += chipHeight + gap;
  }
  if (link) {
    ctx.font = cssFont(500, 22, fonts.sans);
    ctx.fillStyle = shade(colour, 0.25);
    ctx.textAlign = "right";
    const text = truncate(ctx, link, maxWidth);
    ctx.fillText(text, RIGHT, y + 30);
    const width = ctx.measureText(text).width;
    ctx.textAlign = "left";
    arrow(ctx, RIGHT - width - 26, y + 27, 14, shade(colour, 0.25));
  }
}

function contour(draw: Draw) {
  const { ctx, colour } = draw;
  fill(ctx, shade(colour, 0.74));
  glow(ctx, 380, 200, 520, colour, 0.35);
  const stroke = ctx.createLinearGradient(0, 0, W, 0);
  stroke.addColorStop(0, alpha(tint(colour, 0.45), 0.55));
  stroke.addColorStop(0.6, alpha(tint(colour, 0.45), 0.2));
  stroke.addColorStop(1, alpha(tint(colour, 0.45), 0.04));
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  for (let i = 0; i < 19; i += 1) {
    const base = -20 + i * 24;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 12) {
      const y =
        base +
        Math.sin(x / 230 + i * 0.32) * 30 +
        Math.sin(x / 95 + i * 0.9) * 7;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  textBlock(draw, {
    x: RIGHT,
    align: "right",
    maxWidth: 860,
    centerY: H / 2,
    ink: "#ffffff",
    muted: "rgba(255, 255, 255, 0.72)",
    linkColour: tint(colour, 0.55),
  });
}

const DESIGNS: ((draw: Draw) => void)[] = [
  softGradient,
  midnight,
  boldShapes,
  code,
  blueprint,
  minimal,
  skillStack,
  contour,
];
