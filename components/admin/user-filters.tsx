"use client";

import { LoaderCircle, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { inputClass } from "@/components/app/ui";

type Choice = { id: string; label: string };

/**
 * Search, filter and sort for the users list. They live in the address,
 * so the back button, a reload and a shared link all keep them.
 */
export function UserFilters({
  filters,
  sorts,
}: {
  filters: readonly Choice[];
  sorts: readonly Choice[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const timer = useRef<number | undefined>(undefined);

  const go = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    // A new search or filter starts at the first page.
    next.delete("page");
    const search = next.toString();
    start(() => router.replace(search ? `${pathname}?${search}` : pathname));
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const select =
    "h-10 rounded-full border border-line bg-surface px-3.5 text-sm text-ink hover:border-ink/25 focus:border-accent focus:outline-2 focus:outline-accent/25";

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
        />
        <input
          type="search"
          aria-label="Search students by name, email or role"
          placeholder="Search by name, email or role"
          value={query}
          onChange={(event) => {
            const value = event.target.value;
            setQuery(value);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(
              () => go({ q: value.trim() }),
              300,
            );
          }}
          className={`${inputClass} h-10 rounded-full pr-10 pl-10`}
        />
        {pending ? (
          <LoaderCircle
            aria-hidden
            className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-ink-muted"
          />
        ) : query ? (
          <button
            type="button"
            aria-label="Clear the search"
            onClick={() => {
              setQuery("");
              go({ q: "" });
            }}
            className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink"
          >
            <X aria-hidden className="size-3.5" />
          </button>
        ) : null}
      </div>
      <label className="sr-only" htmlFor="admin-user-filter">
        Show
      </label>
      <select
        id="admin-user-filter"
        value={params.get("filter") ?? "all"}
        onChange={(event) =>
          go({ filter: event.target.value === "all" ? "" : event.target.value })
        }
        className={select}
      >
        {filters.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor="admin-user-sort">
        Sort
      </label>
      <select
        id="admin-user-sort"
        value={params.get("sort") ?? "newest"}
        onChange={(event) =>
          go({
            sort: event.target.value === "newest" ? "" : event.target.value,
          })
        }
        className={select}
      >
        {sorts.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}
