/*
 * Place suggestions for the location fields: towns and cities of 15,000
 * people or more, countries, and "Remote". The list is
 * lib/server/places.json (scripts/build-places.mjs, from GeoNames, CC BY
 * 4.0); app/api/places/route.ts serves the matches.
 */

export type PlaceData = {
  countries: Record<string, [name: string, population: number]>;
  places: [city: string, region: string, country: string, population: number][];
};

export type Place = {
  /** What goes in the field: "Berlin, Germany". */
  label: string;
  kind: "city" | "country" | "remote";
};

type Entry = Place & {
  name: string;
  /** The words of the name, and of the region and country. */
  nameWords: string[];
  restWords: string[];
  population: number;
};
export type PlaceIndex = Entry[];

/** Lowercase and without accents, so "sao" finds "São Paulo". */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ł/g, "l")
    .replace(/ø/g, "o")
    .replace(/ß/g, "ss")
    .replace(/æ/g, "ae")
    .replace(/œ/g, "oe")
    .replace(/đ/g, "d")
    .replace(/ı/g, "i")
    .replace(/[‘’`´]/g, "'");
}

const words = (text: string) =>
  text.split(/[\s,\-/()]+/).filter((word) => word.length > 0);

function makeEntry(
  label: string,
  kind: Place["kind"],
  name: string,
  rest: string,
  population: number,
): Entry {
  const folded = fold(name);
  return {
    label,
    kind,
    name: folded,
    nameWords: words(folded),
    restWords: words(fold(rest)),
    population,
  };
}

export function placeIndex(data: PlaceData): PlaceIndex {
  const entries: Entry[] = [
    // Always first when it matches.
    makeEntry("Remote", "remote", "Remote", "", Number.MAX_SAFE_INTEGER),
  ];
  for (const [name, population] of Object.values(data.countries)) {
    entries.push(makeEntry(name, "country", name, "", population));
  }
  for (const [city, region, code, population] of data.places) {
    const country = data.countries[code]?.[0] ?? code;
    const tail = [region, country].filter(Boolean).join(", ");
    entries.push(makeEntry(`${city}, ${tail}`, "city", city, tail, population));
  }
  return entries;
}

/** One of the words starts with `start` ("new york" has "york"). */
function wordStarts(list: string[], start: string): boolean {
  return list.some((word) => word.startsWith(start));
}

/**
 * The places whose name starts with what was typed, the most populous
 * first; then those with a later word that does ("york" → New York).
 * After a comma, the rest narrows by region or country: "portland, me".
 */
export function searchPlaces(
  index: PlaceIndex,
  query: string,
  limit = 8,
): Place[] {
  const [head = "", ...more] = fold(query).split(",");
  const name = head.trim();
  const narrow = more.join(" ").trim();
  if (!name) return [];

  const hits: { entry: Entry; rank: number }[] = [];
  for (const entry of index) {
    const rank =
      entry.name === name
        ? 0
        : entry.name.startsWith(name)
          ? 1
          : wordStarts(entry.nameWords, name)
            ? 2
            : -1;
    if (rank < 0) continue;
    if (narrow && !wordStarts(entry.restWords, narrow)) continue;
    hits.push({ entry, rank });
  }
  hits.sort(
    (a, b) => a.rank - b.rank || b.entry.population - a.entry.population,
  );
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const { entry } of hits) {
    if (seen.has(entry.label)) continue;
    seen.add(entry.label);
    out.push({ label: entry.label, kind: entry.kind });
    if (out.length === limit) break;
  }
  return out;
}
