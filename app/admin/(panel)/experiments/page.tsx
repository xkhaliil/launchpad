import { FlaskConical } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Refresh } from "@/components/admin/refresh";
import {
  AdminHeader,
  Facts,
  numberFormat,
  PageSkeleton,
  Panel,
} from "@/components/admin/ui";
import {
  type Comparison,
  ONBOARDING_LENGTH,
  type OnboardingVariant,
  VARIANT_LABELS,
} from "@/lib/core/experiments";
import { requireAdmin } from "@/lib/server/admin/auth";
import { onboardingExperiment } from "@/lib/server/admin/data";

export const metadata: Metadata = { title: "Experiments" };

export default function AdminExperimentsPage() {
  return (
    <Suspense fallback={<PageSkeleton title="Experiments" />}>
      <Experiments />
    </Suspense>
  );
}

const VARIANTS: OnboardingVariant[] = ["control", "short"];

function share(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–";
}

function verdict(result: Comparison, label: string): string {
  if (result.difference === null)
    return "No new accounts in one of the variants yet.";
  const gap = `${result.difference > 0 ? "+" : "−"}${Math.abs(result.difference).toFixed(1)} points`;
  const p = result.pValue === null ? "" : `, p = ${result.pValue.toFixed(2)}`;
  switch (result.verdict) {
    case "too early":
      return `Too early to call: ${gap} for the short flow${p}. Wait for ${ONBOARDING_LENGTH.minimumPerVariant} accounts in each variant.`;
    case "no difference":
      return `No real difference in ${label} (${gap}${p}).`;
    case "variant wins":
      return `The short flow does better on ${label}: ${gap}${p}.`;
    case "control wins":
      return `The 6-step flow does better on ${label}: ${gap}${p}.`;
  }
}

async function Experiments() {
  await requireAdmin();
  const data = await onboardingExperiment();
  const at = new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const total = data.arms.control.users + data.arms.short.users;
  const state =
    data.flag === "split"
      ? `Running · ${100 - ONBOARDING_LENGTH.split}/${ONBOARDING_LENGTH.split} split`
      : data.flag === "off"
        ? "Off: everyone gets the 6 steps"
        : `Forced: everyone gets ${VARIANT_LABELS[data.flag].toLowerCase()}`;

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Experiments"
        description="A/B tests on new accounts, split by a feature flag."
        actions={<Refresh at={at} />}
      />

      <Panel
        title="Onboarding length"
        id="experiment-onboarding"
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent">
            <FlaskConical aria-hidden className="size-3.5" />
            {state}
          </span>
        }
      >
        <p className="max-w-3xl text-[15px] leading-relaxed">
          {ONBOARDING_LENGTH.hypothesis}
        </p>
        <div className="mt-5">
          <Facts
            items={[
              {
                label: "Started",
                value: new Date(ONBOARDING_LENGTH.startedAt).toLocaleDateString(
                  "en-GB",
                  { day: "numeric", month: "long", year: "numeric" },
                ),
              },
              {
                label: "Who takes part",
                value: `${numberFormat.format(total)} accounts made since then`,
              },
              { label: "Metric", value: ONBOARDING_LENGTH.metric },
              {
                label: "Guardrails",
                value: ONBOARDING_LENGTH.guardrails.join(", "),
              },
              {
                label: "Flag",
                value:
                  "EXPERIMENT_ONBOARDING_LENGTH (split, off, control, short)",
              },
              {
                label: "Assignment",
                value: "A hash of the account id: same variant on every device",
              },
            ]}
          />
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <caption className="sr-only">Results per variant</caption>
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th scope="col" className="py-2 pr-4 font-normal">
                  Variant
                </th>
                <th scope="col" className="py-2 pr-4 text-right font-normal">
                  New accounts
                </th>
                <th scope="col" className="py-2 pr-4 text-right font-normal">
                  Finished onboarding
                </th>
                <th scope="col" className="py-2 pr-4 text-right font-normal">
                  Connected GitHub
                </th>
                <th scope="col" className="py-2 text-right font-normal">
                  Added a degree
                </th>
              </tr>
            </thead>
            <tbody>
              {VARIANTS.map((variant) => {
                const arm = data.arms[variant];
                return (
                  <tr
                    key={variant}
                    className="border-b border-line last:border-0"
                  >
                    <th scope="row" className="py-3 pr-4 text-left font-medium">
                      {VARIANT_LABELS[variant]}
                    </th>
                    <td className="py-3 pr-4 text-right tabular-nums">
                      {numberFormat.format(arm.users)}
                    </td>
                    <td className="py-3 pr-4 text-right font-medium tabular-nums">
                      {share(arm.finished, arm.users)}
                      <span className="ml-1.5 font-normal text-ink-muted">
                        {numberFormat.format(arm.finished)}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums">
                      {share(arm.github, arm.users)}
                    </td>
                    <td className="py-3 text-right tabular-nums">
                      {share(arm.degree, arm.users)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <ul className="mt-5 space-y-1.5 text-sm">
          <li>
            <span className="font-medium">Metric: </span>
            {verdict(data.metric, "finishing onboarding")}
          </li>
          <li className="text-ink-muted">
            <span className="font-medium text-ink">Guardrail: </span>
            {verdict(data.guardrails.github, "connecting GitHub")}
          </li>
          <li className="text-ink-muted">
            <span className="font-medium text-ink">Guardrail: </span>
            {verdict(data.guardrails.degree, "adding a degree")}
          </li>
        </ul>
      </Panel>
    </div>
  );
}
