import { Globe } from "lucide-react";
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { GithubIcon } from "@/components/auth/provider-icons";
import type { SiteData, SiteLink } from "@/lib/sites/data";

/* Pieces every website template uses. */

export type SiteProps = {
  data: SiteData;
  accent: string;
  /** Prefix for in-page anchors, so several copies on one page don't clash. */
  idPrefix?: string;
};

/** The accent as a CSS variable, for `var(--site)` in class names. */
export const accentStyle = (accent: string) =>
  ({ "--site": accent }) as CSSProperties;

/** A link out of the site: a new tab, nothing about the visitor sent along. */
export function Ext({
  href,
  className,
  children,
  label,
}: {
  href: string;
  className?: string;
  children: ReactNode;
  label?: string;
}) {
  const mail = href.startsWith("mailto:");
  return (
    <a
      href={href}
      className={className}
      aria-label={label}
      {...(mail ? {} : { target: "_blank", rel: "noreferrer" })}
    >
      {children}
    </a>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
    </svg>
  );
}

/** The mark for a profile link: GitHub, LinkedIn or a globe. */
export function LinkIcon({
  link,
  className = "size-4",
}: {
  link: SiteLink;
  className?: string;
}) {
  if (link.label === "GitHub") return <GithubIcon className={className} />;
  if (link.label === "LinkedIn") return <LinkedinIcon className={className} />;
  return <Globe className={className} aria-hidden />;
}

/** The profile picture, or the initials in its place. */
export function Portrait({
  data,
  size,
  className = "",
  textClassName = "",
}: {
  data: SiteData;
  /** Pixels, for the image request. */
  size: number;
  className?: string;
  textClassName?: string;
}) {
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden ${className}`}
      style={{ width: size, height: size }}
    >
      {data.photo ? (
        <Image
          src={data.photo}
          alt={data.name}
          width={size}
          height={size}
          sizes={`${size * 2}px`}
          className="size-full object-cover"
        />
      ) : (
        <span className={textClassName} aria-hidden>
          {data.initials}
        </span>
      )}
    </span>
  );
}

/** "Open to backend developer roles · Berlin" from what the profile has. */
export function statusLine(data: SiteData): string {
  return [
    data.role ? `Open to ${data.role.toLowerCase()} roles` : "",
    data.location,
  ]
    .filter(Boolean)
    .join(" · ");
}
