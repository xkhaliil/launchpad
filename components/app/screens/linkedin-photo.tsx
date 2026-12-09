"use client";

import {
  Download,
  ImageUp,
  LoaderCircle,
  RotateCcw,
  RotateCw,
  ScanFace,
  SlidersHorizontal,
  X,
} from "lucide-react";
import posthog from "posthog-js";
import {
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  FRAME_COLOURS,
  FRAME_LABELS,
  FRAME_STYLES,
  FRAME_TEXT_MAX,
  NO_FRAME,
} from "@/lib/linkedin/frames";
import { type Adjustments, PHOTO_FILTERS } from "@/lib/linkedin/photo-look";
import {
  ACCEPTED_PHOTOS,
  cropOf,
  DEFAULT_EDIT,
  FACE_ZOOM,
  type PhotoBackground,
  photoBlob,
  type PhotoEdit,
  type Portrait,
  renderPortrait,
  ZOOM_MAX,
  ZOOM_MIN,
} from "@/lib/linkedin/portrait";
import { setLinkedinDone } from "@/lib/state/actions";
import {
  choosePhoto,
  clearPhoto,
  editPhoto,
  getLinkedinMedia,
  PHOTO_COLOURS,
  photoEditSnapshot,
  restorePhotoEdit,
  useLinkedinMedia,
} from "@/lib/state/linkedin-media";
import { notify } from "@/lib/state/notices";
import { useAppState } from "@/lib/state/store";
import { btn, inputClass, Segmented } from "../ui";
import { saveFile } from "@/lib/download";
import { ColourPicker } from "../colour-picker";
import { useBannerFonts } from "./linkedin-media";

/*
 * The LinkedIn profile photo: choose a picture, and Launchpad frames the
 * face and cuts the person out (lib/linkedin/portrait.ts). Then an editor:
 * crop by dragging, zoom and straighten; a filter; brightness, contrast,
 * saturation and vignette; the background; a frame with a label. All in
 * this browser: the photo is never uploaded.
 */

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/**
 * The photo with every edit, drawn at `size` CSS pixels, or with `fill` as
 * large as its box (then `size` only sets the sharpness).
 */
export function PortraitCanvas({
  portrait,
  edit,
  size,
  fill = false,
  label = "Your profile photo",
  className = "",
}: {
  portrait: Portrait;
  edit: PhotoEdit;
  size: number;
  fill?: boolean;
  label?: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fonts = useBannerFonts();
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    // One drawing per frame, however fast the sliders move.
    const frame = requestAnimationFrame(() => {
      const pixels = Math.round(
        size * Math.min(2, window.devicePixelRatio || 1),
      );
      renderPortrait(element, portrait, edit, pixels, fonts.sans);
    });
    return () => cancelAnimationFrame(frame);
  }, [portrait, edit, size, fonts.sans]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      className={fill ? `block size-full ${className}` : className}
      style={fill ? undefined : { width: size, height: size }}
    />
  );
}

/* ---------------------------------------------------------- the tool --- */

const STEP_TEXT = {
  reading: "Opening the picture…",
  loading:
    "Loading the photo tool… The first time, this downloads about 16 MB.",
  face: "Finding your face…",
  background: "Separating you from the background…",
} as const;

export function PhotoTool() {
  const { photo, edit } = useLinkedinMedia();
  const fonts = useBannerFonts();
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED_PHOTOS.includes(file.type)) {
      notify("Use a JPG, PNG or WebP picture.");
      return;
    }
    // Once the picture is read, the editor opens on it.
    void choosePhoto(file).then(() => {
      if (getLinkedinMedia().photo.status === "ready") setEditing(true);
    });
  };

  if (photo.status === "working") {
    return (
      <div
        role="status"
        className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-5 text-sm ring-1 ring-line"
      >
        <LoaderCircle
          className="size-5 shrink-0 animate-spin text-accent"
          aria-hidden
        />
        {STEP_TEXT[photo.step]}
      </div>
    );
  }

  if (photo.status !== "ready") {
    return (
      <div className="space-y-3">
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event: DragEvent) => {
            event.preventDefault();
            setDragging(false);
            pick(event.dataTransfer.files[0]);
          }}
          className={`flex cursor-pointer flex-col items-center rounded-2xl border border-dashed px-6 py-8 text-center transition-colors ${
            dragging
              ? "border-accent bg-accent-soft"
              : "border-ink/25 hover:border-ink/45"
          }`}
        >
          <span className="grid size-11 place-items-center rounded-full bg-ink text-paper">
            <ImageUp className="size-5" aria-hidden />
          </span>
          <span className="mt-3 font-medium">Choose a photo of you</span>
          <span className="mt-1 max-w-xs text-sm text-ink-muted">
            Or drop it here. Launchpad frames your face and puts a clean
            background behind you; then you can crop, adjust and add a frame.
          </span>
          <input
            type="file"
            accept={ACCEPTED_PHOTOS.join(",")}
            className="sr-only"
            onChange={(event) => {
              pick(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        {photo.status === "failed" ? (
          <p role="alert" className="text-sm text-danger">
            {photo.message}
          </p>
        ) : null}
        <p className="text-xs text-ink-muted">
          Your photo never leaves this device: it is processed in your browser.
        </p>
      </div>
    );
  }

  const { portrait } = photo;
  const download = async () => {
    setSaving(true);
    try {
      saveFile(
        await photoBlob(portrait, edit, fonts.sans),
        "linkedin-photo.jpg",
      );
      setLinkedinDone("photo", true);
      posthog.capture("linkedin_photo_downloaded", {
        background: edit.background.kind,
        filter: edit.filter,
        frame: edit.frame.style,
      });
    } catch {
      notify("The photo could not be saved. Try again.");
    }
    setSaving(false);
  };

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <button
        type="button"
        onClick={() => setEditing(true)}
        aria-label="Edit photo"
        className="shrink-0 self-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        <PortraitCanvas
          portrait={portrait}
          edit={edit}
          size={148}
          className="rounded-full ring-1 ring-line"
        />
      </button>
      <div className="min-w-0 flex-1 space-y-4">
        {!portrait.face ? (
          <p className="rounded-xl bg-accent-soft px-3 py-2 text-sm text-accent-strong">
            No face was found, so the picture is centred. Use Edit to crop it.
          </p>
        ) : portrait.faces > 1 ? (
          <p className="rounded-xl bg-accent-soft px-3 py-2 text-sm text-accent-strong">
            There is more than one person: the largest face is used.
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={btn.primary}
            onClick={() => setEditing(true)}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            Edit photo
          </button>
          <button
            type="button"
            className={btn.secondary}
            onClick={download}
            disabled={saving}
          >
            <Download className="size-4" aria-hidden />
            {saving ? "Saving…" : "Download"}
          </button>
          <button type="button" className={btn.ghost} onClick={clearPhoto}>
            <RotateCcw className="size-4" aria-hidden />
            Another photo
          </button>
        </div>
        <p className="flex gap-1.5 text-xs text-ink-muted">
          <ScanFace className="size-3.5 shrink-0" aria-hidden />
          JPG, 800 × 800. Your photo never leaves this device.
        </p>
      </div>
      <PhotoEditor
        open={editing}
        portrait={portrait}
        onClose={() => setEditing(false)}
      />
    </div>
  );
}

/* ------------------------------------------------------------ editor --- */

type Tab = "filter" | "adjust" | "background" | "frame";

const TABS: { value: Tab; label: string }[] = [
  { value: "filter", label: "Filter" },
  { value: "adjust", label: "Adjust" },
  { value: "background", label: "Background" },
  { value: "frame", label: "Frame" },
];

/** A large dialog, like LinkedIn's own photo editor. Cancel undoes. */
function PhotoEditor({
  open,
  portrait,
  onClose,
}: {
  open: boolean;
  portrait: Portrait;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const before = useRef<PhotoEdit | null>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      before.current = photoEditSnapshot();
      element.showModal();
    }
    if (!open && element.open) element.close();
  }, [open]);

  const cancel = () => {
    if (before.current) restorePhotoEdit(before.current);
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
      className="m-auto w-[min(62rem,calc(100%-1.5rem))] overflow-hidden rounded-3xl bg-paper p-0 text-ink shadow-float ring-1 ring-line backdrop:bg-ink/50 backdrop:backdrop-blur-[2px]"
    >
      {open ? (
        <EditorBody
          titleId={titleId}
          portrait={portrait}
          onCancel={cancel}
          onDone={onClose}
        />
      ) : null}
    </dialog>
  );
}

function EditorBody({
  titleId,
  portrait,
  onCancel,
  onDone,
}: {
  titleId: string;
  portrait: Portrait;
  onCancel: () => void;
  onDone: () => void;
}) {
  const { edit } = useLinkedinMedia();
  const [tab, setTab] = useState<Tab>("filter");
  const zoomId = useId();
  const straightenId = useId();

  return (
    <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
      <header className="flex items-center gap-3 border-b border-line px-5 py-3.5 sm:px-6">
        <h2 id={titleId} className="text-lg font-medium tracking-tight">
          Edit photo
        </h2>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close"
          className={`${btn.icon} -mr-2 ml-auto`}
        >
          <X className="size-4.5" aria-hidden />
        </button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_20rem] md:gap-8">
        <section aria-label="Crop" className="min-w-0 space-y-5">
          <CropViewport portrait={portrait} edit={edit} />

          <div className="flex flex-wrap gap-2">
            {[
              { label: "Head and shoulders", zoom: 1 },
              { label: "Face", zoom: FACE_ZOOM },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={edit.centre === null && edit.zoom === option.zoom}
                onClick={() => editPhoto({ centre: null, zoom: option.zoom })}
                className={`h-8 rounded-full px-3 text-[13px] font-medium transition-colors ${
                  edit.centre === null && edit.zoom === option.zoom
                    ? "bg-ink text-paper"
                    : "bg-surface ring-1 ring-line hover:ring-ink/30"
                }`}
              >
                {option.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => editPhoto({ turn: (edit.turn + 1) % 4 })}
              className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-full bg-surface px-3 text-[13px] font-medium ring-1 ring-line hover:ring-ink/30"
            >
              <RotateCw className="size-3.5" aria-hidden />
              Turn 90°
            </button>
          </div>

          <Slider
            id={zoomId}
            label="Zoom"
            value={edit.zoom}
            min={ZOOM_MIN}
            max={ZOOM_MAX}
            step={0.01}
            shown={`${Math.round(edit.zoom * 100)}%`}
            onChange={(zoom) => editPhoto({ zoom })}
          />
          <Slider
            id={straightenId}
            label="Straighten"
            value={edit.straighten}
            min={-45}
            max={45}
            step={0.5}
            shown={`${edit.straighten > 0 ? "+" : ""}${edit.straighten}°`}
            onChange={(straighten) => editPhoto({ straighten })}
          />
        </section>

        <section aria-label="Look" className="min-w-0">
          <Segmented
            label="Edit"
            value={tab}
            options={TABS}
            onChange={setTab}
          />
          <div className="mt-5">
            {tab === "filter" ? (
              <FilterPanel portrait={portrait} edit={edit} />
            ) : tab === "adjust" ? (
              <AdjustPanel adjust={edit.adjust} />
            ) : tab === "background" ? (
              <BackgroundPanel background={edit.background} />
            ) : (
              <FramePanel portrait={portrait} edit={edit} />
            )}
          </div>
        </section>
      </div>

      <footer className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3.5 sm:px-6">
        <button
          type="button"
          className={`${btn.ghost} -ml-3`}
          onClick={() => editPhoto(DEFAULT_EDIT)}
        >
          <RotateCcw className="size-4" aria-hidden />
          Start over
        </button>
        <span className="ml-auto" />
        <button type="button" className={btn.secondary} onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className={btn.primary} onClick={onDone}>
          Done
        </button>
      </footer>
    </div>
  );
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  shown,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  shown: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="flex items-baseline justify-between text-sm font-medium"
      >
        {label}
        <span className="text-xs font-normal text-ink-muted tabular-nums">
          {shown}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        onDoubleClick={() => onChange(min < 0 ? 0 : min)}
        className="mt-2 w-full accent-accent"
      />
    </div>
  );
}

/** The picture under a round guide: drag to move, wheel or pinch to zoom. */
function CropViewport({
  portrait,
  edit,
}: {
  portrait: Portrait;
  edit: PhotoEdit;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(360);
  const [moving, setMoving] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{
    centre: { x: number; y: number };
    zoom: number;
    at: { x: number; y: number };
    distance: number;
  } | null>(null);
  const crop = cropOf(portrait, edit);
  const base = cropOf(portrait, { ...edit, zoom: 1 }).side;

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setWidth(element.clientWidth || 360),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  /** Moves the picture by a screen distance, whatever its angle. */
  const moveBy = (
    from: { x: number; y: number },
    dx: number,
    dy: number,
    zoom: number,
  ) => {
    const units = base / zoom / width;
    const cos = Math.cos(crop.angle);
    const sin = Math.sin(crop.angle);
    const px = (dx * cos + dy * sin) * units;
    const py = (-dx * sin + dy * cos) * units;
    editPhoto({ centre: { x: from.x - px, y: from.y - py }, zoom });
  };

  const centreOf = (list: { x: number; y: number }[]) => ({
    x: list.reduce((sum, p) => sum + p.x, 0) / list.length,
    y: list.reduce((sum, p) => sum + p.y, 0) / list.length,
  });

  const begin = () => {
    const list = [...pointers.current.values()];
    if (list.length === 0) {
      start.current = null;
      return;
    }
    start.current = {
      centre: { x: crop.x, y: crop.y },
      zoom: edit.zoom,
      at: centreOf(list),
      distance:
        list.length > 1
          ? Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y)
          : 0,
    };
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    setMoving(true);
    begin();
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId) || !start.current) return;
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    const list = [...pointers.current.values()];
    const from = start.current;
    const zoom =
      list.length > 1 && from.distance > 0
        ? clamp(
            (from.zoom *
              Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y)) /
              from.distance,
            ZOOM_MIN,
            ZOOM_MAX,
          )
        : from.zoom;
    const at = centreOf(list);
    moveBy(from.centre, at.x - from.at.x, at.y - from.at.y, zoom);
  };

  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) setMoving(false);
    // The other finger carries on from where things are now.
    begin();
  };

  // The wheel zooms; it must not scroll the dialog meanwhile.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const { zoom } = getLinkedinMedia().edit;
      editPhoto({
        zoom: clamp(
          zoom * Math.exp(-event.deltaY * 0.0015),
          ZOOM_MIN,
          ZOOM_MAX,
        ),
      });
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = width * 0.04;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (moves[event.key]) {
      event.preventDefault();
      const [dx, dy] = moves[event.key];
      moveBy({ x: crop.x, y: crop.y }, dx, dy, edit.zoom);
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      editPhoto({ zoom: clamp(edit.zoom * 1.1, ZOOM_MIN, ZOOM_MAX) });
    } else if (event.key === "-") {
      event.preventDefault();
      editPhoto({ zoom: clamp(edit.zoom / 1.1, ZOOM_MIN, ZOOM_MAX) });
    }
  };

  return (
    <div
      ref={box}
      tabIndex={0}
      role="group"
      aria-label="Crop: drag the photo to move it, scroll or pinch to zoom. Arrow keys move it, plus and minus zoom."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onKeyDown={onKeyDown}
      className={`relative mx-auto aspect-square w-full max-w-[26rem] touch-none overflow-hidden rounded-2xl bg-ink select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${moving ? "cursor-grabbing" : "cursor-grab"}`}
    >
      <PortraitCanvas portrait={portrait} edit={edit} size={width} fill />
      {/* LinkedIn shows a circle: what is outside it is dimmed. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle closest-side, transparent 99.2%, rgba(26, 22, 19, 0.55) 100%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/85"
      />
      {moving ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_33%,rgba(255,255,255,0.35)_33%,rgba(255,255,255,0.35)_calc(33%+1px),transparent_calc(33%+1px),transparent_66%,rgba(255,255,255,0.35)_66%,rgba(255,255,255,0.35)_calc(66%+1px),transparent_calc(66%+1px)),linear-gradient(to_bottom,transparent_33%,rgba(255,255,255,0.35)_33%,rgba(255,255,255,0.35)_calc(33%+1px),transparent_calc(33%+1px),transparent_66%,rgba(255,255,255,0.35)_66%,rgba(255,255,255,0.35)_calc(66%+1px),transparent_calc(66%+1px))]"
        />
      ) : null}
    </div>
  );
}

function FilterPanel({
  portrait,
  edit,
}: {
  portrait: Portrait;
  edit: PhotoEdit;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Filter"
      className="grid grid-cols-4 gap-x-2 gap-y-3"
    >
      {PHOTO_FILTERS.map((filter) => (
        <button
          key={filter.id}
          type="button"
          role="radio"
          aria-checked={edit.filter === filter.id}
          onClick={() => editPhoto({ filter: filter.id })}
          className="group flex flex-col items-center gap-1.5 rounded-xl p-1 text-xs focus-visible:outline-2 focus-visible:outline-accent"
        >
          <PortraitCanvas
            portrait={portrait}
            edit={{ ...edit, filter: filter.id, frame: NO_FRAME }}
            size={64}
            label=""
            className={`rounded-full transition-shadow ${
              edit.filter === filter.id
                ? "ring-2 ring-ink ring-offset-2 ring-offset-paper"
                : "ring-1 ring-line group-hover:ring-ink/30"
            }`}
          />
          <span
            className={
              edit.filter === filter.id ? "font-medium" : "text-ink-muted"
            }
          >
            {filter.name}
          </span>
        </button>
      ))}
    </div>
  );
}

const ADJUSTMENTS: { key: keyof Adjustments; label: string; min: number }[] = [
  { key: "brightness", label: "Brightness", min: -100 },
  { key: "contrast", label: "Contrast", min: -100 },
  { key: "saturation", label: "Saturation", min: -100 },
  { key: "vignette", label: "Vignette", min: 0 },
];

function AdjustPanel({ adjust }: { adjust: Adjustments }) {
  const id = useId();
  const changed = Object.values(adjust).some((value) => value !== 0);
  return (
    <div className="space-y-5">
      {ADJUSTMENTS.map((item) => (
        <Slider
          key={item.key}
          id={`${id}-${item.key}`}
          label={item.label}
          value={adjust[item.key]}
          min={item.min}
          max={100}
          step={1}
          shown={`${adjust[item.key] > 0 && item.min < 0 ? "+" : ""}${adjust[item.key]}`}
          onChange={(value) =>
            editPhoto({ adjust: { ...adjust, [item.key]: value } })
          }
        />
      ))}
      <p className="text-xs text-ink-muted">
        Double-click a slider to set it back.
        {changed ? (
          <>
            {" "}
            <button
              type="button"
              className="underline underline-offset-2 hover:text-ink"
              onClick={() => editPhoto({ adjust: DEFAULT_EDIT.adjust })}
            >
              Reset all
            </button>
          </>
        ) : null}
      </p>
    </div>
  );
}

function BackgroundPanel({ background }: { background: PhotoBackground }) {
  const { linkedin } = useAppState();
  return (
    <div className="space-y-4">
      <ColourPicker
        label="Background colour"
        colours={[...PHOTO_COLOURS, linkedin.colour]}
        value={background.kind === "colour" ? background.colour : null}
        onChange={(colour) =>
          editPhoto({ background: { kind: "colour", colour } })
        }
      />
      <div className="flex gap-2">
        {(
          [
            { kind: "blur", label: "Blurred" },
            { kind: "original", label: "As taken" },
          ] as const
        ).map((option) => (
          <button
            key={option.kind}
            type="button"
            aria-pressed={background.kind === option.kind}
            onClick={() => editPhoto({ background: { kind: option.kind } })}
            className={`h-8 rounded-full px-3 text-[13px] font-medium transition-colors ${
              background.kind === option.kind
                ? "bg-ink text-paper"
                : "bg-surface ring-1 ring-line hover:ring-ink/30"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
      <p className="text-xs leading-5 text-ink-muted">
        A plain colour looks the most professional. The cut-out works best on a
        well-lit photo with your shoulders in it.
      </p>
    </div>
  );
}

function FramePanel({
  portrait,
  edit,
}: {
  portrait: Portrait;
  edit: PhotoEdit;
}) {
  const { linkedin } = useAppState();
  const textId = useId();
  const { frame } = edit;
  const withText = frame.style === "arc" || frame.style === "ring";
  const setFrame = (patch: Partial<typeof frame>) =>
    editPhoto({ frame: { ...frame, ...patch } });

  return (
    <div className="space-y-5">
      <div
        role="radiogroup"
        aria-label="Frame"
        className="grid grid-cols-4 gap-x-2 gap-y-3"
      >
        {FRAME_STYLES.map((style) => (
          <button
            key={style.id}
            type="button"
            role="radio"
            aria-checked={frame.style === style.id}
            onClick={() => setFrame({ style: style.id })}
            className="group flex flex-col items-center gap-1.5 rounded-xl p-1 text-center text-xs focus-visible:outline-2 focus-visible:outline-accent"
          >
            <PortraitCanvas
              portrait={portrait}
              edit={{ ...edit, frame: { ...frame, style: style.id } }}
              size={64}
              label=""
              className={`rounded-full transition-shadow ${
                frame.style === style.id
                  ? "ring-2 ring-ink ring-offset-2 ring-offset-paper"
                  : "ring-1 ring-line group-hover:ring-ink/30"
              }`}
            />
            <span
              className={
                frame.style === style.id ? "font-medium" : "text-ink-muted"
              }
            >
              {style.name}
            </span>
          </button>
        ))}
      </div>

      {frame.style !== "none" ? (
        <>
          {withText ? (
            <div>
              <label htmlFor={textId} className="text-sm font-medium">
                Label
              </label>
              <input
                id={textId}
                value={frame.text}
                maxLength={FRAME_TEXT_MAX}
                onChange={(event) => setFrame({ text: event.target.value })}
                className={`${inputClass} mt-1.5 h-10 text-sm uppercase`}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {FRAME_LABELS.map((text) => (
                  <button
                    key={text}
                    type="button"
                    aria-pressed={frame.text === text}
                    onClick={() => setFrame({ text })}
                    className={`h-7 rounded-full px-2.5 text-xs font-medium transition-colors ${
                      frame.text === text
                        ? "bg-ink text-paper"
                        : "bg-surface ring-1 ring-line hover:ring-ink/30"
                    }`}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <div>
            <p className="text-sm font-medium">Colour</p>
            <div className="mt-2">
              <ColourPicker
                label="Frame colour"
                colours={[...FRAME_COLOURS, linkedin.colour]}
                value={frame.colour}
                onChange={(colour) => setFrame({ colour })}
              />
            </div>
          </div>
        </>
      ) : null}
      <p className="text-xs leading-5 text-ink-muted">
        LinkedIn can also add its own #OpenToWork frame from your profile. Use
        that one or this one, not both.
      </p>
    </div>
  );
}
