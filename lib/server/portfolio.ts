import { cacheLife, cacheTag } from "next/cache";
import { safeAvatarUrl } from "@/lib/core/avatar";
import { type SiteData, siteData } from "@/lib/sites/data";
import { SLUG_PATTERN } from "@/lib/sites/slug";
import {
  ACCENT_COLOURS,
  WEBSITE_TEMPLATES,
  type WebsiteTemplate,
} from "@/lib/state/catalog";
import { db } from "./db";
import { portfolioTag } from "./portfolio-slug";
import { toProfile } from "./state";

/*
 * Public portfolio pages: /portfolio/<slug>. Every student gets an address
 * once onboarded; the page shows only when they have pressed Publish.
 */

export type PublicPortfolio = {
  template: WebsiteTemplate;
  colour: string;
  data: SiteData;
};

/**
 * A published portfolio by its address, or null. Cached; saving the
 * profile or the website refreshes it at once (updateTag).
 */
export async function publicPortfolio(
  slug: string,
): Promise<PublicPortfolio | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(`portfolio-slug-${slug}`);
  if (!SLUG_PATTERN.test(slug)) return null;

  const website = await db().website.findUnique({
    where: { slug },
    include: {
      user: {
        include: {
          profile: {
            include: {
              experiences: true,
              projects: true,
              educations: true,
              skills: true,
              certifications: true,
              languages: true,
            },
          },
        },
      },
    },
  });
  if (!website) return null;
  cacheTag(portfolioTag(website.userId));
  if (!website.published || !website.user.profile) return null;

  const profile = toProfile(website.user.profile, website.user.email);
  const colour =
    typeof (website.colors as { accent?: unknown })?.accent === "string"
      ? (website.colors as { accent: string }).accent
      : ACCENT_COLOURS[0];
  return {
    template: (WEBSITE_TEMPLATES.some((item) => item.id === website.template)
      ? website.template
      : "minimal") as WebsiteTemplate,
    colour: /^#[0-9a-f]{6}$/i.test(colour) ? colour : ACCENT_COLOURS[0],
    // The phone number stays off public pages.
    data: siteData(
      { ...profile, phone: "" },
      safeAvatarUrl(website.user.avatarUrl),
    ),
  };
}
