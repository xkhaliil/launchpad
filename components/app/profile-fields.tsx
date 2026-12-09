"use client";

import { Globe, Laptop, MapPin } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import type { Place } from "@/lib/core/places";
import { fold } from "@/lib/core/places";
import {
  headlineSuggestions,
  matchStart,
  ROLES,
  searchRoles,
} from "@/lib/core/roles";
import type { ExperienceLevel } from "@/lib/core/types";
import { Combobox } from "./combobox";

/*
 * Profile fields with suggestions, shared by onboarding and Profile: the
 * location (places as you type), the target role and the headline. Each
 * still takes whatever the student writes.
 */

/** Answers already fetched, so going back over letters costs nothing. */
const placeCache = new Map<string, Place[]>();

function usePlaces(query: string, typing: boolean) {
  const typed = query.trim();
  const [result, setResult] = useState<{ query: string; places: Place[] }>({
    query: "",
    places: [],
  });
  const wanted = typing && typed.length >= 2;
  const cached = wanted ? placeCache.get(typed.toLowerCase()) : undefined;

  useEffect(() => {
    if (!wanted || cached) return;
    const controller = new AbortController();
    // A short pause, so a fast typist sends one request, not five.
    const timer = window.setTimeout(() => {
      fetch(`/api/places?q=${encodeURIComponent(typed)}`, {
        signal: controller.signal,
      })
        .then((response) => (response.ok ? response.json() : { places: [] }))
        .then((data: { places: Place[] }) => {
          placeCache.set(typed.toLowerCase(), data.places);
          setResult({ query: typed, places: data.places });
        })
        .catch(() => {});
    }, 120);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [typed, wanted, cached]);

  if (!wanted) return { places: [], loading: false };
  if (cached) return { places: cached, loading: false };
  if (result.query === typed) return { places: result.places, loading: false };
  // While the next answer is on its way, the last one, narrowed to what is
  // now typed, stays.
  const narrowed =
    result.query && fold(typed).startsWith(fold(result.query))
      ? result.places.filter((place) =>
          fold(place.label).startsWith(fold(typed)),
        )
      : [];
  return { places: narrowed, loading: true };
}

const PLACE_ICON: Record<Place["kind"], ReactNode> = {
  city: <MapPin className="size-4" />,
  country: <Globe className="size-4" />,
  remote: <Laptop className="size-4" />,
};

export function LocationField({
  value,
  onChange,
  label = "Location",
  hint,
  placeholder = "Start typing a city",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  hint?: ReactNode;
  placeholder?: string;
  className?: string;
}) {
  // Suggestions only once the student types here, not for a saved value.
  const [typing, setTyping] = useState(false);
  const { places, loading } = usePlaces(value, typing);
  return (
    <Combobox
      label={label}
      hint={hint}
      value={value}
      placeholder={placeholder}
      autoComplete="address-level2"
      className={className}
      onChange={(next) => {
        setTyping(true);
        onChange(next);
      }}
      onPick={(next) => {
        setTyping(false);
        onChange(next);
      }}
      options={places
        .filter((place) => place.label !== value)
        .map((place) => ({
          value: place.label,
          icon: PLACE_ICON[place.kind],
        }))}
      loading={loading}
      empty="No match. You can still write any place."
      footer="Places from GeoNames (CC BY 4.0)"
    />
  );
}

export function RoleField({
  value,
  onChange,
  label = "Target role",
  hint,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <Combobox
      label={label}
      hint={hint}
      value={value}
      placeholder="Start typing, e.g. data, backend, security"
      className={className}
      onChange={onChange}
      // Nothing typed: every role, to browse.
      options={searchRoles(value, value.trim() ? 8 : ROLES.length).map(
        (role) => ({
          value: role.title,
          detail: role.group,
        }),
      )}
      empty="Not in the list: keep your own wording."
    />
  );
}

export function HeadlineField({
  value,
  onChange,
  role,
  level,
  location,
  skills,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  role: string;
  level: ExperienceLevel;
  location?: string;
  skills?: string[];
  className?: string;
}) {
  const suggestions = headlineSuggestions({ role, level, location, skills });
  const typed = fold(value.trim());
  // Nothing typed: every suggestion. Typing: the ones it starts.
  const options = suggestions.filter(
    (item) => !typed || (fold(item).startsWith(typed) && fold(item) !== typed),
  );
  return (
    <Combobox
      label="Headline"
      hint={role ? "Pick a suggestion or write your own" : "Optional"}
      value={value}
      placeholder={suggestions[0] ?? "Backend developer"}
      className={className}
      onChange={onChange}
      options={options.map((item) => ({ value: item }))}
    />
  );
}

/** A field with a fixed list of suggestions (degrees, fields of study). */
export function ListField({
  label,
  hint,
  value,
  onChange,
  list,
  placeholder,
  className,
}: {
  label: string;
  hint?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  list: string[];
  placeholder?: string;
  className?: string;
}) {
  return (
    <Combobox
      label={label}
      hint={hint}
      value={value}
      placeholder={placeholder}
      className={className}
      onChange={onChange}
      options={matchStart(list, value)
        .filter((item) => item !== value)
        .map((item) => ({ value: item }))}
    />
  );
}
