"use client";

import { ExternalLink, Link2, Monitor, Rocket, Smartphone } from "lucide-react";
import posthog from "posthog-js";
import { memo, useMemo, useState } from "react";
import { Site } from "@/components/sites";
import { type SiteData, siteData } from "@/lib/sites/data";
import {
  ACCENT_COLOURS,
  WEBSITE_TEMPLATES,
  type WebsiteTemplate,
} from "@/lib/state/catalog";
import { ask } from "@/lib/state/questions";
import { updateAppState, useAppState } from "@/lib/state/store";
import { CopyButton } from "../copy-button";
import { ScreenMotion } from "../motion";
import { btn, PageHeader, Segmented } from "../ui";

type WebsiteState = ReturnType<typeof useAppState>["website"];

function setWebsite(change: Partial<WebsiteState>) {
  updateAppState((state) => ({
    ...state,
    website: { ...state.website, ...change },
  }));
}

/* Thumbnails: each template drawn at desktop width, then scaled down. */
const THUMB_WIDTH = 1280;
const THUMB_SCALE = 0.16;

const TemplatePicker = memo(function TemplatePicker({
  data,
  colour,
  value,
}: {
  data: SiteData;
  colour: string;
  value: WebsiteTemplate;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Design"
      className="-mx-1 flex snap-x [scrollbar-width:thin] gap-4 overflow-x-auto px-1 pt-1 pb-3"
    >
      {WEBSITE_TEMPLATES.map((template) => {
        const active = template.id === value;
        return (
          <div
            key={template.id}
            className="relative w-[204px] shrink-0 snap-start"
          >
            <div
              aria-hidden
              inert
              className={`h-[128px] overflow-hidden rounded-2xl bg-surface transition-shadow ${
                active
                  ? "ring-2 ring-ink ring-offset-2 ring-offset-paper"
                  : "ring-1 ring-line"
              }`}
            >
              <div
                className="pointer-events-none origin-top-left select-none [&_*]:animate-none!"
                style={{
                  width: THUMB_WIDTH,
                  transform: `scale(${THUMB_SCALE})`,
                }}
              >
                <Site
                  template={template.id}
                  data={data}
                  accent={colour}
                  idPrefix={`thumb-${template.id}-`}
                />
              </div>
            </div>
            <p className="mt-2.5 text-sm font-medium">{template.name}</p>
            <p className="text-xs leading-5 text-ink-muted">
              {template.description}
            </p>
            {/* The whole card picks the design. */}
            <button
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={`${template.name}: ${template.description}`}
              onClick={() => setWebsite({ template: template.id })}
              className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            />
          </div>
        );
      })}
    </div>
  );
});

const DEVICES = [
  { value: "desktop", label: "Desktop" },
  { value: "phone", label: "Phone" },
] as const;

export function WebsiteScreen() {
  const { profile, website, account } = useAppState();
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  // The public address: /portfolio/<name>-<number>, made once onboarded.
  const path = website.slug ? `/portfolio/${website.slug}` : null;
  const origin = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
  const link = path ? `${origin}${path}` : null;
  const shown = link
    ? link.replace(/^https?:\/\//, "")
    : "Your link appears after onboarding";
  const data = useMemo(
    () => siteData(profile, account.avatarUrl),
    [profile, account.avatarUrl],
  );
  const current = WEBSITE_TEMPLATES.find(
    (item) => item.id === website.template,
  );

  return (
    <ScreenMotion id="website" className="space-y-8">
      <PageHeader
        title="Website"
        stat={website.published ? "Published" : "Draft"}
        statLabel={
          website.published
            ? "anyone with your link can see it"
            : "only you can see it"
        }
        actions={
          website.published ? (
            <>
              {path ? (
                <a
                  href={path}
                  target="_blank"
                  rel="noreferrer"
                  className={`${btn.accent} h-11 px-5`}
                >
                  <ExternalLink className="size-4" aria-hidden />
                  Open my site
                </a>
              ) : null}
              <button
                type="button"
                className={btn.secondary}
                onClick={async () => {
                  if (await ask.unpublishWebsite()) {
                    setWebsite({ published: false });
                  }
                }}
              >
                Unpublish
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`${btn.accent} h-11 px-5`}
              disabled={!path}
              onClick={async () => {
                if (!path) return;
                const url = new URL(path, window.location.origin).href;
                if (!(await ask.publishWebsite(url))) return;
                setWebsite({ published: true });
                posthog.capture("website_published");
              }}
            >
              <Rocket className="size-4" aria-hidden />
              Publish
            </button>
          )
        }
      >
        It updates by itself when your profile changes. Publish to put it online
        at your own link; unpublish takes it down at once.
      </PageHeader>

      <section
        data-motion="tile"
        data-motion-hide
        aria-labelledby="design-title"
      >
        <h2 id="design-title" className="sr-only">
          Design
        </h2>
        <TemplatePicker
          data={data}
          colour={website.colour}
          value={website.template}
        />
      </section>

      {/* Colour, address and device, above the preview. */}
      <div
        data-motion="tile"
        data-motion-hide
        className="flex flex-wrap items-center gap-x-5 gap-y-3"
      >
        <div className="flex gap-1.5" role="radiogroup" aria-label="Colour">
          {ACCENT_COLOURS.map((colour) => (
            <button
              key={colour}
              type="button"
              role="radio"
              aria-checked={website.colour === colour}
              aria-label={`Colour ${colour}`}
              onClick={() => setWebsite({ colour })}
              className={`size-7 rounded-full ring-offset-2 ring-offset-paper ${website.colour === colour ? "ring-2 ring-ink" : ""}`}
              style={{ background: colour }}
            />
          ))}
        </div>
        <div className="flex h-9 min-w-0 items-center gap-2 rounded-full bg-surface pr-1 pl-3 text-sm ring-1 ring-line">
          <Link2 className="size-4 shrink-0 text-ink-muted" aria-hidden />
          <span className="min-w-0 truncate" title={link ?? undefined}>
            <span className="sr-only">Your link: </span>
            {shown}
          </span>
          {link ? (
            <CopyButton text={link} label="Copy link" size="small" />
          ) : null}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {device === "desktop" ? (
            <Monitor className="size-4 text-ink-muted" aria-hidden />
          ) : (
            <Smartphone className="size-4 text-ink-muted" aria-hidden />
          )}
          <Segmented
            label="Preview size"
            value={device}
            options={DEVICES}
            onChange={setDevice}
          />
        </div>
      </div>

      <div
        data-motion="tile"
        data-motion-hide
        className={
          device === "phone"
            ? "flex justify-center rounded-[1.75rem] bg-sand/60 px-4 py-10"
            : ""
        }
      >
        <div
          className={
            device === "phone"
              ? "w-[390px] max-w-full overflow-hidden rounded-[2.75rem] border-[10px] border-ink bg-ink shadow-lift"
              : "min-w-0 overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-lift"
          }
        >
          {device === "desktop" ? (
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <span className="size-2.5 rounded-full bg-line" aria-hidden />
              <span className="size-2.5 rounded-full bg-line" aria-hidden />
              <span className="size-2.5 rounded-full bg-line" aria-hidden />
              <span className="ml-2 min-w-0 truncate rounded-full bg-paper px-3 py-1 text-xs text-ink-muted">
                {shown}
              </span>
              <span className="ml-auto hidden text-xs text-ink-muted sm:inline">
                {current?.name}
              </span>
            </div>
          ) : null}
          <div
            className={
              device === "phone"
                ? "max-h-[760px] [scrollbar-width:none] overflow-y-auto rounded-[2rem] bg-white"
                : ""
            }
          >
            <Site
              template={website.template}
              data={data}
              accent={website.colour}
            />
          </div>
        </div>
      </div>
    </ScreenMotion>
  );
}
