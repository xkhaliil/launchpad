import {
  FileUp,
  GitBranch,
  Globe,
  KeyRound,
  type LucideIcon,
  Send,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { relativeTime } from "@/lib/core/admin-metrics";
import type { ActivityItem, ActivityKind } from "@/lib/server/admin/data";
import { Empty } from "./ui";

export const ACTIVITY_KINDS: {
  id: ActivityKind;
  label: string;
  icon: LucideIcon;
}[] = [
  { id: "signup", label: "Sign-ups", icon: UserPlus },
  { id: "application", label: "Applications", icon: Send },
  { id: "github", label: "GitHub", icon: GitBranch },
  { id: "website", label: "Websites", icon: Globe },
  { id: "document", label: "Documents", icon: FileUp },
  { id: "ai-key", label: "AI keys", icon: KeyRound },
];

const ICON = Object.fromEntries(
  ACTIVITY_KINDS.map((kind) => [kind.id, kind.icon]),
) as Record<ActivityKind, LucideIcon>;

/** What students did, newest first, each linking to the student. */
export function ActivityList({
  items,
  now,
}: {
  items: ActivityItem[];
  now: Date;
}) {
  if (items.length === 0) {
    return <Empty>Nothing has happened yet.</Empty>;
  }
  return (
    <ol className="divide-y divide-line">
      {items.map((item) => {
        const Icon = ICON[item.kind];
        return (
          <li key={item.id} className="flex items-start gap-3 py-3">
            <span
              aria-hidden
              className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-ink/5 text-ink-muted"
            >
              <Icon className="size-4" strokeWidth={1.75} />
            </span>
            <p className="min-w-0 flex-1 text-sm leading-6">
              <Link
                href={`/admin/users/${item.user.id}`}
                className="font-medium hover:underline focus-visible:outline-2 focus-visible:outline-accent"
              >
                {item.user.name}
              </Link>{" "}
              <span className="text-ink/80">{item.text}</span>
            </p>
            <time
              dateTime={item.at.toISOString()}
              title={item.at.toLocaleString("en-GB")}
              className="shrink-0 pt-0.5 text-xs whitespace-nowrap text-ink-muted"
            >
              {relativeTime(item.at, now)}
            </time>
          </li>
        );
      })}
    </ol>
  );
}
