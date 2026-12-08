import { NextResponse } from "next/server";
import { currentUser } from "@/lib/server/auth";
import { loadState } from "@/lib/server/state";

/** The signed-in student's data, for the app screens (lib/state/store.ts). */
export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  try {
    return NextResponse.json(await loadState(user), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Loading the app state failed", error);
    return NextResponse.json(
      { error: "Your data could not be loaded." },
      { status: 500 },
    );
  }
}
