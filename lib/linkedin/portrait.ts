import { mix, tint } from "./colour";
import { drawFrame, NO_FRAME, type PhotoFrame } from "./frames";
import {
  type Adjustments,
  applyLook,
  type FilterId,
  isNeutral,
  lookFor,
  NO_ADJUSTMENTS,
} from "./photo-look";

/*
 * A LinkedIn profile photo from any picture of the student, entirely in the
 * browser: the picture never leaves the device. MediaPipe (Apache-2.0)
 * finds the face, to frame it, and separates the person from the
 * background, so a plain colour can go behind them.
 *
 * The WebAssembly runtime is served from /mediapipe/wasm (copied from the
 * package by scripts/copy-mediapipe.mjs); the two models load from Google's
 * model storage, pinned to a version, and the browser keeps them cached.
 */

const WASM_PATH = "/mediapipe/wasm";
const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";
const SEGMENT_MODEL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite";

/** Large photos are scaled down first: the result is 800 px anyway. */
const MAX_SIDE = 1600;
export const PHOTO_SIZE = 800;
export const ACCEPTED_PHOTOS = ["image/jpeg", "image/png", "image/webp"];
export const MAX_PHOTO_BYTES = 25 * 1024 * 1024;

export type Box = { x: number; y: number; width: number; height: number };

export type Portrait = {
  /** The picture, upright and at most MAX_SIDE. */
  original: HTMLCanvasElement;
  /** The person alone: the background is transparent. */
  person: HTMLCanvasElement;
  face: Box | null;
  /** How many faces were found (the largest is used). */
  faces: number;
};

/** A plain or soft colour, a blur of the real background, or the photo as it is. */
export type PhotoBackground =
  { kind: "colour"; colour: string } | { kind: "blur" } | { kind: "original" };

export type Step = "loading" | "face" | "background";

export class PhotoProblem extends Error {}

/* ---------------------------------------------------- the two models --- */

type Vision = typeof import("@mediapipe/tasks-vision");
type Models = {
  vision: Vision;
  face: import("@mediapipe/tasks-vision").FaceDetector;
  segmenter: import("@mediapipe/tasks-vision").ImageSegmenter;
};

let models: Promise<Models> | null = null;

/**
 * MediaPipe prints routine log lines ("INFO: Created TensorFlow Lite
 * XNNPACK delegate", "W0000 …") through console.error, which development
 * tools then count as errors. While it works, only those lines are dropped.
 */
const ROUTINE = /^(INFO:|[IW]\d{4} |Graph successfully started)/;
let hushed = 0;
let realError: typeof console.error | null = null;

async function hush<T>(work: () => T | Promise<T>): Promise<T> {
  if (hushed++ === 0) {
    realError = console.error;
    const pass = realError;
    console.error = (...args: unknown[]) => {
      if (typeof args[0] === "string" && ROUTINE.test(args[0])) return;
      pass(...args);
    };
  }
  try {
    return await work();
  } finally {
    if (--hushed === 0 && realError) {
      console.error = realError;
      realError = null;
    }
  }
}

/** Loads once per page; a failed load can be tried again. */
function loadModels(): Promise<Models> {
  models ??= (async () => {
    const vision = await import("@mediapipe/tasks-vision");
    const fileset = await vision.FilesetResolver.forVisionTasks(WASM_PATH);
    const [face, segmenter] = await Promise.all([
      vision.FaceDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: FACE_MODEL },
        runningMode: "IMAGE",
        minDetectionConfidence: 0.5,
      }),
      vision.ImageSegmenter.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: SEGMENT_MODEL },
        runningMode: "IMAGE",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      }),
    ]);
    return { vision, face, segmenter };
  })().catch((error: unknown) => {
    models = null;
    throw error;
  });
  return models;
}

/* --------------------------------------------------------- preparing --- */

function canvas(width: number, height: number): HTMLCanvasElement {
  const element = document.createElement("canvas");
  element.width = Math.max(1, Math.round(width));
  element.height = Math.max(1, Math.round(height));
  return element;
}

function context(element: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = element.getContext("2d", { willReadFrequently: false });
  if (!ctx) throw new PhotoProblem("This browser cannot edit images.");
  return ctx;
}

/** Upright (EXIF orientation applied) and no larger than MAX_SIDE. */
async function decode(file: File): Promise<HTMLCanvasElement> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoProblem(
      "This file could not be opened as a picture. Try a JPG or PNG.",
    );
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const element = canvas(bitmap.width * scale, bitmap.height * scale);
  const ctx = context(element);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, element.width, element.height);
  bitmap.close();
  return element;
}

/** 0 → 0 and 1 → 1 with a soft, short edge between `low` and `high`. */
export function edge(p: number, low = 0.3, high = 0.7): number {
  const t = Math.min(1, Math.max(0, (p - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

/** Lets the screen show the new step before the next blocking step. */
function paint(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 0)),
  );
}

/**
 * Reads the picture: frames the face and cuts the person out. `onStep`
 * says what is happening, for the screen.
 */
export async function preparePortrait(
  file: File,
  onStep: (step: Step) => void,
): Promise<Portrait> {
  if (!ACCEPTED_PHOTOS.includes(file.type)) {
    throw new PhotoProblem("Use a JPG, PNG or WebP picture.");
  }
  if (file.size > MAX_PHOTO_BYTES) {
    throw new PhotoProblem("This picture is over 25 MB. Use a smaller one.");
  }
  const original = await decode(file);
  onStep("loading");
  await paint();
  let loaded: Models;
  try {
    loaded = await hush(loadModels);
  } catch {
    throw new PhotoProblem(
      "The photo tool could not load. Check your connection and try again.",
    );
  }

  onStep("face");
  await paint();
  const { detections } = await hush(() => loaded.face.detect(original));
  const boxes = detections
    .map((detection) => detection.boundingBox)
    .filter((box): box is NonNullable<typeof box> => Boolean(box))
    .map((box) => ({
      x: box.originX,
      y: box.originY,
      width: box.width,
      height: box.height,
    }))
    .sort((a, b) => b.width * b.height - a.width * a.height);

  onStep("background");
  await paint();
  const result = await hush(() => loaded.segmenter.segment(original));
  const masks = result.confidenceMasks ?? [];
  const person = canvas(original.width, original.height);
  try {
    if (masks.length === 0) throw new PhotoProblem("No mask");
    // Category 0 is the background; the person is everything else.
    const background = masks[0];
    const maskWidth = background.width;
    const maskHeight = background.height;
    const values = background.getAsFloat32Array();
    const mask = canvas(maskWidth, maskHeight);
    const maskCtx = context(mask);
    const pixels = maskCtx.createImageData(maskWidth, maskHeight);
    for (let i = 0; i < values.length; i += 1) {
      pixels.data[i * 4 + 3] = Math.round(edge(1 - values[i]) * 255);
    }
    maskCtx.putImageData(pixels, 0, 0);
    const ctx = context(person);
    ctx.drawImage(original, 0, 0);
    ctx.globalCompositeOperation = "destination-in";
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(mask, 0, 0, person.width, person.height);
  } catch {
    throw new PhotoProblem(
      "The background could not be separated in this picture. Try another one.",
    );
  } finally {
    for (const mask of masks) mask.close();
    result.close?.();
  }

  return { original, person, face: boxes[0] ?? null, faces: boxes.length };
}

/* --------------------------------------------------------- rendering --- */

/** Everything the student can change about the photo. */
export type PhotoEdit = {
  /** The middle of the crop, in picture pixels; null: framed on the face. */
  centre: { x: number; y: number } | null;
  /** 1: head and shoulders; above 1 is closer. */
  zoom: number;
  /** Quarter turns, 0 to 3. */
  turn: number;
  /** Degrees, -45 to 45. */
  straighten: number;
  filter: FilterId;
  adjust: Adjustments;
  background: PhotoBackground;
  frame: PhotoFrame;
};

export const DEFAULT_EDIT: PhotoEdit = {
  centre: null,
  zoom: 1,
  turn: 0,
  straighten: 0,
  filter: "original",
  adjust: NO_ADJUSTMENTS,
  background: { kind: "colour", colour: "#e8ecf1" },
  frame: NO_FRAME,
};

export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 4;
/** "Face": the face fills most of the circle. */
export const FACE_ZOOM = 1.5;

/**
 * The square to cut: the head fills about half of it, with the face a
 * little above the middle, as in a studio portrait. `zoom` above 1 is
 * closer. Without a face, the top middle of the picture.
 */
export function cropFor(
  face: Box | null,
  width: number,
  height: number,
  zoom = 1,
): Box {
  if (!face) {
    const side = Math.min(width, height) / zoom;
    return { x: (width - side) / 2, y: 0, width: side, height: side };
  }
  const side = (face.height * 2.7) / zoom;
  const centreX = face.x + face.width / 2;
  const centreY = face.y + face.height / 2;
  return {
    x: centreX - side / 2,
    y: centreY - side * 0.43,
    width: side,
    height: side,
  };
}

/** Where the crop is: its middle, its side and its angle (radians). */
export function cropOf(
  portrait: { face: Box | null; original: { width: number; height: number } },
  edit: Pick<PhotoEdit, "centre" | "zoom" | "turn" | "straighten">,
) {
  const { width, height } = portrait.original;
  const framed = cropFor(portrait.face, width, height, 1);
  const side = framed.width / edit.zoom;
  const { face } = portrait;
  // Framed on the face: it stays 43% from the top at any zoom.
  const centre =
    edit.centre ??
    (face
      ? {
          x: face.x + face.width / 2,
          y: face.y + face.height / 2 + side * 0.07,
        }
      : { x: framed.x + framed.width / 2, y: framed.y + framed.height / 2 });
  return {
    x: Math.min(width, Math.max(0, centre.x)),
    y: Math.min(height, Math.max(0, centre.y)),
    side,
    angle: ((edit.turn * 90 + edit.straighten) * Math.PI) / 180,
  };
}

/** A tiny copy of the picture: drawn large, it is a soft blur. */
function blurredOf(portrait: Portrait): HTMLCanvasElement {
  const cached = blurCache.get(portrait);
  if (cached) return cached;
  const { original } = portrait;
  const scale = 40 / Math.max(original.width, original.height);
  const small = canvas(original.width * scale, original.height * scale);
  const ctx = context(small);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(original, 0, 0, small.width, small.height);
  blurCache.set(portrait, small);
  return small;
}
const blurCache = new WeakMap<Portrait, HTMLCanvasElement>();

/**
 * Draws the finished photo, `size` pixels square, on `target`: background,
 * the person, the look, then the frame. `family`: the font for frame text.
 */
export function renderPortrait(
  target: HTMLCanvasElement,
  portrait: Portrait,
  edit: PhotoEdit,
  size = PHOTO_SIZE,
  family = "system-ui, sans-serif",
) {
  target.width = size;
  target.height = size;
  const ctx = context(target);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const { original, person } = portrait;
  const crop = cropOf(portrait, edit);
  const { background } = edit;

  /** Draws `source` (picture-sized) through the crop. */
  const place = (source: CanvasImageSource) => {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(crop.angle);
    const scale = size / crop.side;
    ctx.scale(scale, scale);
    ctx.translate(-crop.x, -crop.y);
    ctx.drawImage(source, 0, 0, original.width, original.height);
    ctx.restore();
  };

  if (background.kind === "colour") {
    // A studio backdrop: lighter behind the head, the colour at the edges.
    const studio = ctx.createRadialGradient(
      size / 2,
      size * 0.38,
      size * 0.05,
      size / 2,
      size * 0.45,
      size * 0.78,
    );
    studio.addColorStop(0, tint(background.colour, 0.22));
    studio.addColorStop(1, mix(background.colour, "#000000", 0.08));
    ctx.fillStyle = studio;
    ctx.fillRect(0, 0, size, size);
  } else {
    // Past the picture's edges (after moving or turning it): a soft blur.
    const blurred = blurredOf(portrait);
    const cover = Math.max(size / blurred.width, size / blurred.height) * 1.1;
    ctx.drawImage(
      blurred,
      (size - blurred.width * cover) / 2,
      (size - blurred.height * cover) / 2,
      blurred.width * cover,
      blurred.height * cover,
    );
    place(background.kind === "blur" ? blurred : original);
  }
  if (background.kind !== "original") place(person);

  const look = lookFor(edit.filter, edit.adjust);
  if (!isNeutral(look, edit.adjust.vignette)) {
    const pixels = ctx.getImageData(0, 0, size, size);
    applyLook(pixels.data, size, size, look, edit.adjust.vignette);
    ctx.putImageData(pixels, 0, 0);
  }
  drawFrame(ctx, size, edit.frame, family);
}

/** The finished photo as a JPG, ready to download. */
export function photoBlob(
  portrait: Portrait,
  edit: PhotoEdit,
  family?: string,
): Promise<Blob> {
  const target = canvas(PHOTO_SIZE, PHOTO_SIZE);
  renderPortrait(target, portrait, edit, PHOTO_SIZE, family);
  return new Promise((resolve, reject) =>
    target.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new PhotoProblem("Could not save.")),
      "image/jpeg",
      0.92,
    ),
  );
}
