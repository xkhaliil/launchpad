import { NextResponse } from "next/server";
import { toCsv } from "@/lib/core/admin-metrics";
import { adminSession } from "@/lib/server/admin/auth";
import { displayName, exportUsers, toUserQuery } from "@/lib/server/admin/data";

/** The users list as a CSV file, with the same search and filters. */
export async function GET(request: Request) {
  if (!(await adminSession())) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const rows = await exportUsers(toUserQuery(params));
  const csv = toCsv([
    [
      "Name",
      "Email",
      "Plan",
      "Subscription",
      "Onboarded",
      "Target role",
      "Readiness",
      "Applications",
      "Documents",
      "GitHub",
      "Website",
      "Joined",
      "Last active",
    ],
    ...rows.map((row) => [
      displayName(row),
      row.email,
      row.plan,
      row.subscriptionStatus,
      row.onboardingDone,
      row.profile?.targetRole ?? "",
      row.readiness,
      row._count.jobAds,
      row._count.uploadedFiles,
      row.githubConnection?.username ?? "",
      row.website?.published ? "published" : "draft",
      row.createdAt.toISOString(),
      row.lastSeenAt?.toISOString() ?? "",
    ]),
  ]);
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="launchpad-users-${day}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
