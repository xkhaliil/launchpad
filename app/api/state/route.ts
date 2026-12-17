import { after, NextResponse } from "next/server";
import { currentUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { loadState } from "@/lib/server/state";
import { startTimer } from "@/lib/server/timing";

const HOUR = 3_600_000;

/** The signed-in student's data, for the app screens (lib/state/store.ts). */
export async function GET() {
  // Timed for the service level objectives (lib/core/slo.ts): only server
  // errors count against it.
  const timer = startTimer("state.load");
  const response = await load();
  timer.stop(response.status < 500);
  return response;
}

async function load() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  try {
    const state = await loadState(user);
    // When they last used the app, for the admin panel: at most hourly,
    // after the answer is sent.
    after(() =>
      db()
        .user.updateMany({
          where: {
            id: user.id,
            OR: [
              { lastSeenAt: null },
              { lastSeenAt: { lt: new Date(Date.now() - HOUR) } },
            ],
          },
          data: { lastSeenAt: new Date() },
        })
        .catch((error: unknown) => console.error("Last seen not saved", error)),
    );
    return NextResponse.json(state, {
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
