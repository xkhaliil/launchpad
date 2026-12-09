"use client";

import { ArrowRight, Check, ChevronDown, Sparkles } from "lucide-react";
import posthog from "posthog-js";
import { useState } from "react";
import { aiReady } from "@/lib/core/ai-vendors";
import { BANNER_DESIGNS } from "@/lib/linkedin/banner";
import { setLinkedinDone } from "@/lib/state/actions";
import { writeLinkedinTexts } from "@/lib/state/ai";
import { type LinkedinField, LINKEDIN_FIELDS } from "@/lib/state/catalog";
import { linkedinAiStale } from "@/lib/state/linkedin";
import { useLinkedinMedia } from "@/lib/state/linkedin-media";
import { notify } from "@/lib/state/notices";
import { ask } from "@/lib/state/questions";
import { useAppState } from "@/lib/state/store";
import { linkedinText } from "@/lib/state/suggestions";
import { Avatar } from "../../avatar";
import { CopyButton } from "../copy-button";
import { ScreenMotion } from "../motion";
import { useReview } from "../review";
import { Badge, btn, Card, listClass, PageHeader } from "../ui";
import {
  BannerCanvas,
  BannerTool,
  PHOTO_SPOT,
  useBannerContent,
  useBannerFonts,
} from "./linkedin-media";
import { PhotoTool, PortraitCanvas } from "./linkedin-photo";

const FIELD_NAMES: Record<LinkedinField, string> = {
  headline: "Headline",
  about: "About",
  experience: "Experience",
  skills: "Top skills",
  url: "Custom URL",
  banner: "Banner",
  photo: "Profile photo",
};

const LIMITS: Partial<Record<LinkedinField, number>> = {
  headline: 220,
  about: 2600,
};

/** The top of a LinkedIn profile, in our own styling: banner and photo. */
function ProfileTop() {
  const { profile, linkedin, account } = useAppState();
  const { content } = useBannerContent();
  const fonts = useBannerFonts();
  const { photo, edit } = useLinkedinMedia();
  const design = Math.min(linkedin.banner, BANNER_DESIGNS.length - 1);
  return (
    <div className="relative">
      <BannerCanvas
        design={design}
        content={content}
        colour={linkedin.colour}
        fonts={fonts}
        label={`Your banner: ${BANNER_DESIGNS[design].name}`}
      />
      <div
        className="absolute aspect-square overflow-hidden rounded-full border-4 border-surface bg-ink"
        style={PHOTO_SPOT}
      >
        {photo.status === "ready" ? (
          <PortraitCanvas
            portrait={photo.portrait}
            edit={edit}
            size={160}
            fill
          />
        ) : (
          <Avatar
            name={profile.fullName}
            src={account.avatarUrl}
            pixels={160}
            className="size-full text-xl"
          />
        )}
      </div>
    </div>
  );
}

export function LinkedinScreen() {
  const { profile, linkedin, linkedinAi, ai } = useAppState();
  const aiProvider = aiReady(ai);
  const review = useReview();
  const suggestions = review.linkedin;
  const [open, setOpen] = useState<LinkedinField | null>(null);
  const [writing, setWriting] = useState(false);
  const left = review.countFor("linkedin");
  const isDone = (field: LinkedinField) => linkedin.done.includes(field);
  const stale = linkedinAiStale(profile, linkedinAi);

  const write = async () => {
    // Texts the AI wrote before are replaced.
    if (linkedinAi && !(await ask.rewriteLinkedin())) return;
    setWriting(true);
    const done = await writeLinkedinTexts();
    setWriting(false);
    if (done) {
      posthog.capture("linkedin_ai_texts_written");
      notify("The AI rewrote your LinkedIn texts.", "success");
    }
  };

  return (
    <ScreenMotion id="linkedin" className="space-y-8">
      <PageHeader
        title="LinkedIn"
        stat={`${linkedin.done.length}/${LINKEDIN_FIELDS.length}`}
        statLabel="fields done"
        actions={
          <>
            {aiProvider ? (
              <button
                type="button"
                className={btn.secondary}
                disabled={writing}
                onClick={write}
              >
                <Sparkles className="size-4" aria-hidden />
                {writing
                  ? "Writing…"
                  : linkedinAi
                    ? "Rewrite with AI"
                    : "Write with AI"}
              </button>
            ) : null}
            {left > 0 ? (
              <button
                type="button"
                className={`${btn.accent} h-11 px-5`}
                onClick={() => review.open({ area: "linkedin" })}
              >
                Copy {left} text{left === 1 ? "" : "s"}
                <ArrowRight className="size-4" aria-hidden />
              </button>
            ) : null}
          </>
        }
      >
        LinkedIn does not let apps edit profiles: you copy each field and paste
        it in.
      </PageHeader>

      {linkedinAi ? (
        <p role="status" className="-mt-4 text-sm text-ink-muted">
          {stale
            ? "Your profile changed since the AI wrote these texts. Rewrite them to include the change."
            : `Written by AI on ${new Date(linkedinAi.at).toLocaleDateString(
                "en-GB",
                { day: "numeric", month: "long" },
              )}, from your profile only. Read each one before you paste it.`}
        </p>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-10">
        {/* A LinkedIn-like preview, in our own styling. */}
        <Card pad="none" className="overflow-hidden xl:sticky xl:top-24">
          <ProfileTop />
          {/* Room for the photo, which hangs below the banner. */}
          <div className="px-5 pb-6 sm:px-6" style={{ paddingTop: "8%" }}>
            <p className="text-xl font-medium">{profile.fullName}</p>
            <p className="mt-1 text-sm">{suggestions?.headline ?? "…"}</p>
            <p className="mt-1 text-sm text-ink-muted">{profile.location}</p>
            <div className="mt-6 border-t border-line pt-5">
              <p className="font-medium">About</p>
              <p className="mt-2 line-clamp-5 text-sm leading-6 whitespace-pre-line text-ink-muted">
                {suggestions?.about}
              </p>
            </div>
            <div className="mt-6 border-t border-line pt-5">
              <p className="font-medium">Top skills</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {suggestions?.skills.map((skill) => (
                  <li key={skill}>
                    <Badge>{skill}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>

        {/* The checklist: one field open at a time. */}
        <ul
          className={listClass}
          data-motion="tile"
          data-motion-hide
          aria-label="LinkedIn fields"
        >
          {LINKEDIN_FIELDS.map((field) => {
            const done = isDone(field);
            const text = suggestions ? linkedinText(field, suggestions) : null;
            const expanded = open === field;
            const limit = LIMITS[field];
            return (
              <li key={field}>
                <div className="flex items-center gap-3 py-2.5">
                  <button
                    type="button"
                    aria-pressed={done}
                    aria-label={`${FIELD_NAMES[field]} done`}
                    onClick={() => setLinkedinDone(field, !done)}
                    className={`grid size-7 shrink-0 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                      done
                        ? "bg-success text-surface"
                        : "ring-1 ring-ink/20 hover:ring-ink/45"
                    }`}
                  >
                    {done ? (
                      <Check className="size-3.5" strokeWidth={3} aria-hidden />
                    ) : null}
                  </button>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`field-${field}`}
                    onClick={() => setOpen(expanded ? null : field)}
                    className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <span
                      className={`truncate text-[15px] font-medium ${done ? "text-ink-muted" : ""}`}
                    >
                      {FIELD_NAMES[field]}
                    </span>
                    <ChevronDown
                      aria-hidden
                      className={`size-4 shrink-0 text-ink/40 transition-transform ${expanded ? "rotate-180" : ""}`}
                    />
                  </button>
                  {text ? (
                    <CopyButton
                      text={text}
                      size="small"
                      onCopied={() => setLinkedinDone(field, true)}
                    />
                  ) : null}
                </div>
                {expanded ? (
                  <div id={`field-${field}`} className="pb-5 pl-10">
                    {field === "banner" ? (
                      <BannerTool />
                    ) : field === "photo" ? (
                      <PhotoTool />
                    ) : text ? (
                      <>
                        <p className="rounded-2xl bg-surface p-4 text-sm leading-6 whitespace-pre-line ring-1 ring-line">
                          {text}
                        </p>
                        {limit ? (
                          <p
                            className={`mt-1.5 text-xs tabular-nums ${text.length > limit ? "text-danger" : "text-ink-muted"}`}
                          >
                            {text.length} / {limit} characters
                          </p>
                        ) : null}
                      </>
                    ) : (
                      <p className="text-sm text-ink-muted" aria-live="polite">
                        Drafting from your profile…
                      </p>
                    )}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </ScreenMotion>
  );
}
