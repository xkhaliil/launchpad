import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { type NextRequest, NextResponse } from "next/server";
import {
  type PlaceData,
  type PlaceIndex,
  placeIndex,
  searchPlaces,
} from "@/lib/core/places";

/*
 * Place suggestions for the location fields: GET /api/places?q=ber.
 * The list (lib/server/places.json, from GeoNames, CC BY 4.0) is read once
 * per server instance; next.config.ts ships it with this route. The answer
 * is the same for everyone, so it is cached.
 */

let index: Promise<PlaceIndex> | null = null;

function load(): Promise<PlaceIndex> {
  index ??= readFile(
    join(process.cwd(), "lib", "server", "places.json"),
    "utf8",
  )
    .then((text) => placeIndex(JSON.parse(text) as PlaceData))
    .catch((error: unknown) => {
      index = null;
      throw error;
    });
  return index;
}

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  try {
    const places = searchPlaces(await load(), query, 8);
    return NextResponse.json(
      { places },
      {
        headers: {
          "Cache-Control": "public, max-age=3600, s-maxage=86400",
        },
      },
    );
  } catch (error) {
    console.error("Place suggestions failed", error);
    return NextResponse.json({ places: [] }, { status: 500 });
  }
}
