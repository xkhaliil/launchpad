"use client";

import { Check, Download } from "lucide-react";
import posthog from "posthog-js";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { initials } from "@/lib/core/avatar";
import {
  BANNER_DESIGNS,
  BANNER_HEIGHT,
  BANNER_WIDTH,
  type BannerContent,
  type BannerFonts,
  drawBanner,
  handleOf,
  PHOTO_ZONE,
} from "@/lib/linkedin/banner";
import { setLinkedinDone } from "@/lib/state/actions";
import { ACCENT_COLOURS } from "@/lib/state/catalog";
import {
  resetBannerWords,
  setBannerWords,
  useLinkedinMedia,
} from "@/lib/state/linkedin-media";
import { notify } from "@/lib/state/notices";
import { updateAppState, useAppState } from "@/lib/state/store";
import { saveFile } from "@/lib/download";
import { ColourPicker } from "../colour-picker";
import { btn, inputClass } from "../ui";

export { saveFile };

/*
 * The LinkedIn banner, and pieces the photo tool shares (linkedin-photo.tsx):
 * made here, downloaded, then uploaded to LinkedIn by the student (apps
 * cannot change a LinkedIn profile). Everything is drawn in the browser.
 */

/* -------------------------------------------------------------- shared --- */

const FALLBACK_FONTS: BannerFonts = {
  sans: "system-ui, sans-serif",
  mono: "ui-monospace, monospace",
};

/** The page's fonts, once loaded, so the canvas draws with them. */
export function useBannerFonts(): BannerFonts {
  const [fonts, setFonts] = useState<BannerFonts>(FALLBACK_FONTS);
  useEffect(() => {
    let live = true;
    const style = getComputedStyle(document.documentElement);
    const found: BannerFonts = {
      sans:
        style.getPropertyValue("--font-nohemi").trim() || FALLBACK_FONTS.sans,
      mono:
        style.getPropertyValue("--font-geist-mono").trim() ||
        FALLBACK_FONTS.mono,
    };
    void Promise.all([
      document.fonts.load(`400 32px ${found.sans}`),
      document.fonts.load(`500 32px ${found.sans}`),
      document.fonts.load(`400 32px ${found.mono}`),
    ])
      .catch(() => undefined)
      .then(() => {
        if (live) setFonts(found);
      });
    return () => {
      live = false;
    };
  }, []);
  return fonts;
}

function shortLink(url: string): string {
  return url
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/$/, "");
}

/** The banner's wording: the student's changes, else their profile. */
export function useBannerContent() {
  const { profile, website } = useAppState();
  const { banner } = useLinkedinMedia();
  const portfolio =
    website.published && website.slug && typeof window !== "undefined"
      ? `${window.location.host}/portfolio/${website.slug}`
      : "";
  const defaults = useMemo(
    () => ({
      headline: profile.headline.trim() || profile.targetRole.trim(),
      detail: profile.skills
        .slice(0, 4)
        .map((skill) => skill.name)
        .join(" · "),
      link: shortLink(
        profile.links.website || portfolio || profile.links.github || "",
      ),
    }),
    [profile, portfolio],
  );
  const content = useMemo<BannerContent>(
    () => ({
      headline: banner.headline ?? defaults.headline,
      detail: banner.detail ?? defaults.detail,
      link: banner.link ?? defaults.link,
      handle: handleOf(profile.fullName),
      initials: initials(profile.fullName),
    }),
    [banner, defaults, profile.fullName],
  );
  return { content, defaults, edited: Object.keys(banner).length > 0 };
}

/** A banner drawn at the canvas's on-screen size, sharp on any screen. */
export function BannerCanvas({
  design,
  content,
  colour,
  fonts,
  label,
  className = "",
}: {
  design: number;
  content: BannerContent;
  colour: string;
  fonts: BannerFonts;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const draw = () => {
      const width = element.clientWidth || 400;
      const pixels = Math.round(
        width * Math.min(2, window.devicePixelRatio || 1),
      );
      element.width = pixels;
      element.height = Math.round(pixels / 4);
      const ctx = element.getContext("2d");
      if (!ctx) return;
      const scale = pixels / BANNER_WIDTH;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawBanner(ctx, design, content, colour, fonts);
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => observer.disconnect();
  }, [design, content, colour, fonts]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      className={`block aspect-4/1 w-full ${className}`}
    />
  );
}

/* -------------------------------------------------------------- banner --- */

/** Where LinkedIn's photo will cover the banner, as a share of its size. */
export const PHOTO_SPOT = {
  left: `${((PHOTO_ZONE.x - PHOTO_ZONE.r) / BANNER_WIDTH) * 100}%`,
  top: `${((PHOTO_ZONE.y - PHOTO_ZONE.r) / BANNER_HEIGHT) * 100}%`,
  width: `${((PHOTO_ZONE.r * 2) / BANNER_WIDTH) * 100}%`,
};

export function BannerTool() {
  const { linkedin } = useAppState();
  const { content, defaults, edited } = useBannerContent();
  const fonts = useBannerFonts();
  const id = useId();
  const [saving, setSaving] = useState(false);
  const design = Math.min(linkedin.banner, BANNER_DESIGNS.length - 1);

  const choose = (patch: { banner?: number; colour?: string }) =>
    updateAppState((state) => ({
      ...state,
      linkedin: { ...state.linkedin, ...patch },
    }));

  const download = async () => {
    setSaving(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = BANNER_WIDTH;
      canvas.height = BANNER_HEIGHT;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No canvas");
      drawBanner(ctx, design, content, linkedin.colour, fonts);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (!blob) throw new Error("No image");
      saveFile(blob, "linkedin-banner.png");
      setLinkedinDone("banner", true);
      posthog.capture("linkedin_banner_downloaded", {
        design: BANNER_DESIGNS[design].name,
      });
    } catch {
      notify("The banner could not be saved. Try again.");
    }
    setSaving(false);
  };

  const fields = [
    { key: "headline", label: "Headline", placeholder: "Backend developer" },
    {
      key: "detail",
      label: "Second line",
      placeholder: "Go · Python · PostgreSQL",
    },
    { key: "link", label: "Link", placeholder: "yourname.dev" },
  ] as const;

  return (
    <div className="space-y-6">
      {/* The large preview, for screens without the profile preview beside. */}
      <div className="relative xl:hidden">
        <BannerCanvas
          design={design}
          content={content}
          colour={linkedin.colour}
          fonts={fonts}
          label={`Banner preview: ${BANNER_DESIGNS[design].name}`}
          className="rounded-xl ring-1 ring-line"
        />
        <span
          aria-hidden
          className="absolute aspect-square rounded-full border-2 border-dashed border-white/80 bg-ink/15"
          style={PHOTO_SPOT}
        />
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Design</legend>
        <div
          role="radiogroup"
          aria-label="Design"
          className="mt-2 grid grid-cols-2 gap-3"
        >
          {BANNER_DESIGNS.map((item, index) => (
            <button
              key={item.name}
              type="button"
              role="radio"
              aria-checked={design === index}
              onClick={() => choose({ banner: index })}
              className={`group rounded-xl p-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                design === index
                  ? "bg-surface ring-2 ring-ink"
                  : "ring-1 ring-line hover:ring-ink/30"
              }`}
            >
              <BannerCanvas
                design={index}
                content={content}
                colour={linkedin.colour}
                fonts={fonts}
                label=""
                className="pointer-events-none rounded-lg"
              />
              <span className="flex items-center gap-1.5 px-1 pt-2 pb-0.5 text-sm font-medium">
                {item.name}
                {design === index ? (
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                ) : null}
              </span>
              <span className="block px-1 pb-0.5 text-xs text-ink-muted">
                {item.note}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <p className="text-sm font-medium">Colour</p>
        <div className="mt-2">
          <ColourPicker
            label="Banner colour"
            colours={ACCENT_COLOURS}
            value={linkedin.colour}
            onChange={(colour) => choose({ colour })}
          />
        </div>
      </div>

      <fieldset className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <legend className="text-sm font-medium">Wording</legend>
          {edited ? (
            <button
              type="button"
              className="text-sm text-ink-muted underline-offset-2 hover:text-ink hover:underline"
              onClick={resetBannerWords}
            >
              Back to my profile
            </button>
          ) : (
            <span className="text-xs text-ink-muted">From your profile</span>
          )}
        </div>
        {fields.map((field) => (
          <label
            key={field.key}
            htmlFor={`${id}-${field.key}`}
            className="block"
          >
            <span className="text-xs text-ink-muted">{field.label}</span>
            <input
              id={`${id}-${field.key}`}
              value={content[field.key]}
              placeholder={defaults[field.key] || field.placeholder}
              maxLength={120}
              onChange={(event) =>
                setBannerWords({ [field.key]: event.target.value })
              }
              className={`${inputClass} mt-1 h-10 text-sm`}
            />
          </label>
        ))}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={btn.primary}
          onClick={download}
          disabled={saving}
        >
          <Download className="size-4" aria-hidden />
          {saving ? "Saving…" : "Download banner"}
        </button>
        <p className="text-xs text-ink-muted">
          PNG, 1584 × 396, LinkedIn&apos;s size. On LinkedIn, open your profile
          and choose the pencil on the banner.
        </p>
      </div>
    </div>
  );
}
