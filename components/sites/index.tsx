import type { ComponentType } from "react";
import type { WebsiteTemplate } from "@/lib/state/catalog";
import { AuroraSite } from "./aurora";
import { BentoSite } from "./bento";
import { EditorialSite } from "./editorial";
import { MagazineSite } from "./magazine";
import { ResumeSite } from "./resume";
import type { SiteProps } from "./shared";
import { SplitSite } from "./split";
import { StudioSite } from "./studio";
import { TerminalSite } from "./terminal";
import { TimelineSite } from "./timeline";

/*
 * The student website templates (plan.md, section 6.7). Each is its own
 * design, not a variation: its own layout, typeface and way of using the
 * accent. They lay themselves out by the width they are given (container
 * queries), so the same component serves the preview, the phone preview
 * and the thumbnails.
 */

export const SITE_TEMPLATES: Record<
  WebsiteTemplate,
  ComponentType<SiteProps>
> = {
  minimal: EditorialSite,
  developer: TerminalSite,
  studio: StudioSite,
  classic: MagazineSite,
  timeline: TimelineSite,
  cards: BentoSite,
  aurora: AuroraSite,
  resume: ResumeSite,
  split: SplitSite,
};

export function Site({
  template,
  ...props
}: SiteProps & { template: WebsiteTemplate }) {
  const Template = SITE_TEMPLATES[template] ?? EditorialSite;
  // A student's website looks the same whatever theme the viewer uses.
  return (
    <div data-theme="light" className="contents">
      <Template {...props} />
    </div>
  );
}
