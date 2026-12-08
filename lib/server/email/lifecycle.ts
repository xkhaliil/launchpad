import { after } from "next/server";
import { proWelcomeEmail, welcomeEmail } from "@/lib/email/templates";
import type { SessionUser } from "../auth";
import { db } from "../db";
import { appUrl, sendQuietly } from "./send";

/*
 * Emails that follow something the student did: the welcome after
 * onboarding, and the thank-you when Pro starts. They go out after the
 * response, so they never slow the app down, and a failure is only logged.
 */

/** Runs after the response when there is one; otherwise now (tests). */
function later(task: () => Promise<void>) {
  try {
    after(task);
  } catch {
    void task();
  }
}

const longDate = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/** Whether a save is the one that finishes onboarding. */
export async function finishesOnboarding(user: SessionUser, patch: unknown) {
  const onboarded =
    !!patch &&
    typeof patch === "object" &&
    (patch as { onboarded?: unknown }).onboarded === true;
  if (!onboarded) return false;
  const row = await db().user.findUnique({
    where: { id: user.id },
    select: { onboardingDone: true },
  });
  return !row?.onboardingDone;
}

export function sendWelcome(user: SessionUser) {
  later(async () => {
    const profile = await db().profile.findUnique({
      where: { userId: user.id },
      select: { fullName: true },
    });
    await sendQuietly(
      user.email,
      welcomeEmail({ name: profile?.fullName ?? "", appUrl: appUrl() }),
      { tag: "welcome", idempotencyKey: `welcome-${user.id}` },
    );
  });
}

/** The students on this Stripe customer who are not on Pro yet. */
export async function notYetPro(customerId: string) {
  return db().user.findMany({
    where: { stripeCustomerId: customerId, plan: { not: "pro" } },
    select: { id: true, email: true, profile: { select: { fullName: true } } },
  });
}

export function sendProWelcome(
  students: Awaited<ReturnType<typeof notYetPro>>,
  subscriptionId: string | null,
  renews: Date | null,
) {
  for (const student of students) {
    later(() =>
      sendQuietly(
        student.email,
        proWelcomeEmail({
          name: student.profile?.fullName ?? "",
          appUrl: appUrl(),
          renewsOn: renews ? longDate(renews) : null,
        }),
        {
          tag: "pro-welcome",
          // The webhook and the return from checkout both notice it.
          idempotencyKey: `pro-${subscriptionId ?? student.id}`,
        },
      ),
    );
  }
}
