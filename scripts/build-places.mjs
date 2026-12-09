// Builds lib/server/places.json, the places the location fields suggest
// (lib/core/places.ts searches it), from GeoNames' free data (CC BY 4.0,
// https://www.geonames.org). Only needed to refresh the list.
//
// Download and unzip these three files from
// https://download.geonames.org/export/dump/ into one folder:
//   cities15000.zip (unzipped: cities15000.txt), countryInfo.txt,
//   admin1CodesASCII.txt
// then: node scripts/build-places.mjs <that folder>
//
// Output: { countries: { [code]: [name, population] },
//           places: [[city, region, countryCode, population], ...] }
// with the region only where the city name repeats within its country (or
// in the United States, where people write the state), largest first.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const folder = process.argv[2];
if (!folder) {
  console.error(
    "Usage: node scripts/build-places.mjs <folder with the GeoNames files>",
  );
  process.exit(1);
}
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rows = (file) =>
  readFileSync(join(folder, file), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split("\t"));

const countries = {};
for (const row of rows("countryInfo.txt")) {
  countries[row[0]] = [row[4], Number(row[7]) || 0];
}

const regions = new Map(
  rows("admin1CodesASCII.txt").map((row) => [row[0], row[1]]),
);

// Towns and cities; not districts of a city (PPLX), nor historical,
// abandoned or destroyed places.
const KEEP = /^PPL(A\d?|C|G|L|S)?$/;
const seen = new Set();
const places = [];
for (const row of rows("cities15000.txt")) {
  const [, name, , , , , , code, country, , admin1] = row;
  const population = Number(row[14]) || 0;
  if (!KEEP.test(code) || !countries[country] || population < 15000) continue;
  const region = regions.get(`${country}.${admin1}`) ?? "";
  const key = `${name}|${region}|${country}`;
  if (seen.has(key)) continue;
  seen.add(key);
  places.push({ name, region, country, population });
}

// The region is shown only where it tells two places apart.
const count = new Map();
for (const place of places) {
  const key = `${place.name}|${place.country}`;
  count.set(key, (count.get(key) ?? 0) + 1);
}
places.sort((a, b) => b.population - a.population);
const out = {
  source: "GeoNames (https://www.geonames.org), CC BY 4.0",
  countries,
  places: places.map((place) => [
    place.name,
    place.country === "US" || count.get(`${place.name}|${place.country}`) > 1
      ? place.region
      : "",
    place.country,
    place.population,
  ]),
};
const target = join(root, "lib", "server", "places.json");
writeFileSync(target, JSON.stringify(out));
console.log(
  `build-places: ${out.places.length} places, ${Object.keys(countries).length} countries → lib/server/places.json`,
);
