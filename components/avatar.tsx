"use client";

import Image from "next/image";
import { useState } from "react";
import { initials } from "@/lib/core/avatar";

/*
 * A round avatar: the GitHub or Google profile picture when there is one,
 * otherwise (or when it fails to load) the initials on ink.
 */

export function Avatar({
  name,
  src,
  pixels = 36,
  className = "size-9 text-xs",
}: {
  name: string;
  src?: string | null;
  /** The drawn size, for the image request (size-9 = 36). */
  pixels?: number;
  /** Size and text classes. */
  className?: string;
}) {
  // Remember which picture failed, so a new one gets its own chance.
  const [failed, setFailed] = useState<string | null>(null);
  const showPicture = !!src && failed !== src;

  return (
    <span
      aria-hidden
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-ink font-medium text-paper ${className}`}
    >
      {showPicture ? (
        <Image
          src={src}
          alt=""
          width={pixels}
          height={pixels}
          // Twice the size for sharp screens.
          sizes={`${pixels * 2}px`}
          className="size-full object-cover"
          onError={() => setFailed(src)}
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}
