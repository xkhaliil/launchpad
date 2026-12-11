"use client";

import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  FileText,
  GitBranch,
  Mail,
  Send,
  Trophy,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import {
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { type NextStep, nextSteps, STATUSES } from "@/lib/core/applications";
import { checkCv } from "@/lib/core/ats";
import type { Fix } from "@/lib/core/evaluation";
import { Site } from "@/components/sites";
import { BANNER_DESIGNS } from "@/lib/linkedin/banner";
import { siteData } from "@/lib/sites/data";
import { HEALTH_BANDS, repoCounts } from "@/lib/state/github";
import { LINKEDIN_FIELDS } from "@/lib/state/catalog";
import { demoNow } from "@/lib/state/clock";
import { useCvPrefs } from "@/lib/state/cv-prefs";
import { evaluation, cvHasContent, sinceLabel } from "@/lib/state/selectors";
import { useAppState } from "@/lib/state/store";
import { REVIEW_FOR } from "@/lib/state/suggestions";
import { CvDocument } from "../cv-document";
import { CountUp, ScreenMotion } from "../motion";
import { useReview } from "../review";
import { btn } from "../ui";
import { STATUS_DOT } from "./job-parts";
import {
  BannerCanvas,
  useBannerContent,
  useBannerFonts,
} from "./linkedin-media";
import { ReadinessTrend } from "./readiness-trend";

/*
 * Home: where the student stands and what to do next, on one calm page.
 * The readiness score and its trend, the plan that raises it, every area's
 * share, the applications coming up, and live previews of the materials
 * themselves. Real data only, no decoration (plan.md, sections 6.9 and 7.1).
 */

const card = "rounded-[1.5rem] bg-surface p-5 ring-1 ring-line sm:p-6";

/**
 * Starts a step where it is quickest: in the review panel when the app has
 * suggestions for it, otherwise on the screen where it is done.
 */
function StartStep({
  fix,
  className,
  children,
}: {
  fix: Fix;
  className: string;
  children: ReactNode;
}) {
  const { open, countFor } = useReview();
  const area = REVIEW_FOR[fix.areaId];
  if (area && countFor(area) > 0) {
    return (
      <button
        type="button"
        className={className}
        onClick={() => open({ area })}
      >
        {children}
      </button>
    );
  }
  return (
    <Link href={fix.href} className={className}>
      {children}
    </Link>
  );
}

const subscribeClock = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(timer);
};
const readClock = () => Math.floor(Date.now() / 60_000) * 60_000;

/**
 * The time to the minute, or null while the page hydrates: the server
 * pre-renders with a fixed date, so the date and greeting wait for the
 * browser's clock instead of rendering text that would not match.
 */
function useClock(): number | null {
  return useSyncExternalStore(subscribeClock, readClock, () => null);
}

function greeting(now: Date) {
  const hour = now.getHours();
  return hour < 5
    ? "Good evening"
    : hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";
}

/** A section heading with an optional link on the right. */
function CardHead({
  title,
  id,
  action,
}: {
  title: string;
  id: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 id={id} className="text-[15px] font-medium">
        {title}
      </h2>
      {action}
    </div>
  );
}

function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-1 text-sm text-ink-muted transition-colors hover:text-ink"
    >
      {children}
      <ArrowRight
        className="size-3.5 transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}

/* ------------------------------------------------------------- the page --- */

export function DashboardScreen() {
  const state = useAppState();
  const { profile, history, jobAds } = state;
  const result = evaluation(state);
  const clock = useClock();
  // Prerendering reads a fixed date; the browser, the real time.
  const now = new Date(clock ?? demoNow());
  const first = history[0];
  const delta = first ? result.total - first.score : 0;
  const steps = nextSteps(jobAds, now);
  const week = steps.filter((step) => {
    if (!step.when) return false;
    const days = (Date.parse(step.when) - now.getTime()) / 86400000;
    return days <= 7;
  });
  const firstName = profile.fullName.trim().split(/\s+/)[0];
  const doneAreas = result.areas.filter(
    (area) => area.points === area.max,
  ).length;

  const summary =
    week.length > 0
      ? `${week.length} date${week.length === 1 ? "" : "s"} to keep this week, and ${result.topFixes.length} step${result.topFixes.length === 1 ? "" : "s"} on your plan.`
      : result.topFixes.length > 0
        ? `Nothing due this week. Your next step is worth ${result.topFixes[0].gain} points.`
        : "Everything is in place. Add a job ad to tailor your next application.";

  return (
    <ScreenMotion id="home" className="@container space-y-8">
      <header data-motion="tile" data-motion-hide>
        <p className="min-h-5 text-sm text-ink-muted">
          {clock === null
            ? null
            : now.toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
        </p>
        <h1 className="mt-1 text-3xl leading-tight font-medium tracking-tight sm:text-[2.5rem]">
          {clock === null ? "Welcome back" : greeting(now)}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="mt-1.5 text-ink-muted">{summary}</p>
      </header>

      <div className="grid grid-cols-1 gap-5 @3xl:grid-cols-12">
        {/* Where the student stands, and how it is going. */}
        <section
          aria-labelledby="readiness-title"
          data-motion="tile"
          data-motion-hide
          className={`${card} @3xl:col-span-7 @5xl:col-span-8`}
        >
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div>
              <h2 id="readiness-title" className="text-sm text-ink-muted">
                Readiness for{" "}
                {profile.targetRole.trim().toLowerCase() || "your target"} roles
              </h2>
              <p className="mt-2 flex items-baseline gap-2">
                <CountUp
                  value={result.total}
                  className="text-6xl leading-none font-medium tracking-[-0.045em] sm:text-7xl"
                />
                <span className="text-xl text-ink-muted">/100</span>
              </p>
              {first && delta !== 0 ? (
                <p className="mt-3 flex items-center gap-1.5 text-sm">
                  <span
                    className={`inline-flex items-center gap-1 font-medium ${delta > 0 ? "text-success" : "text-danger"}`}
                  >
                    {delta > 0 ? (
                      <TrendingUp className="size-4" aria-hidden />
                    ) : (
                      <TrendingDown className="size-4" aria-hidden />
                    )}
                    {delta > 0 ? "+" : "−"}
                    {Math.abs(delta)} points
                  </span>
                  <span className="text-ink-muted">
                    since {sinceLabel(first.at)}
                  </span>
                </p>
              ) : null}
            </div>
            <p className="text-sm text-ink-muted sm:text-right">
              <span className="font-medium text-ink">
                {doneAreas} of {result.areas.length}
              </span>{" "}
              areas complete
            </p>
          </div>
          <div className="mt-6">
            <ReadinessTrend
              history={history}
              current={result.total}
              now={now.getTime()}
            />
          </div>
        </section>

        {/* What raises it, in order. */}
        <section
          aria-labelledby="plan-title"
          data-motion="tile"
          data-motion-hide
          className={`${card} flex flex-col @3xl:col-span-5 @5xl:col-span-4`}
        >
          <CardHead
            id="plan-title"
            title="Your plan"
            action={
              result.topFixes.length > 0 ? (
                <span className="text-sm text-ink-muted">
                  +{result.topFixes.reduce((sum, fix) => sum + fix.gain, 0)}{" "}
                  points
                </span>
              ) : null
            }
          />
          <Plan fixes={result.topFixes} />
        </section>

        <section
          aria-labelledby="areas-title"
          data-motion="tile"
          data-motion-hide
          className={`${card} flex flex-col @3xl:col-span-5`}
        >
          <CardHead id="areas-title" title="Score by area" />
          <ul className="mt-4 space-y-1">
            {result.areas.map((area) => {
              const complete = area.points === area.max;
              return (
                <li key={area.id}>
                  <Link
                    href={area.href}
                    className="group -mx-2 grid grid-cols-[7.5rem_minmax(0,1fr)_3.25rem_1rem] items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-ink/4 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <span className="truncate text-sm">{area.label}</span>
                    <span
                      aria-hidden
                      className="h-1.5 overflow-hidden rounded-full bg-ink/8"
                    >
                      <span
                        data-motion="fill"
                        className={`block h-full rounded-full ${complete ? "bg-success" : "bg-ink"}`}
                        style={{ width: `${(area.points / area.max) * 100}%` }}
                      />
                    </span>
                    <span className="text-right text-sm tabular-nums">
                      {area.points}
                      <span className="text-ink-muted">/{area.max}</span>
                    </span>
                    {complete ? (
                      <Check
                        className="size-4 text-success"
                        strokeWidth={2.5}
                        aria-label="complete"
                      />
                    ) : (
                      <ArrowRight
                        className="size-4 text-ink/25 transition-colors group-hover:text-ink"
                        aria-hidden
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-auto pt-4 text-xs leading-5 text-ink-muted">
            Each area is worth its share of the 100 points; the bar is how much
            of it you have.
          </p>
        </section>

        <section
          aria-labelledby="applications-title"
          data-motion="tile"
          data-motion-hide
          className={`${card} @3xl:col-span-7`}
        >
          <CardHead
            id="applications-title"
            title="Applications"
            action={
              jobAds.length > 0 ? (
                <MoreLink href="/jobs">All applications</MoreLink>
              ) : null
            }
          />
          <Applications steps={steps} />
        </section>
      </div>

      <section
        aria-labelledby="materials-title"
        data-motion="tile"
        data-motion-hide
      >
        <div className="flex items-baseline justify-between">
          <h2 id="materials-title" className="text-[15px] font-medium">
            Your materials
          </h2>
          <span className="text-sm text-ink-muted">What employers see</span>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-5 @lg:grid-cols-2 @5xl:grid-cols-4">
          <CvTile />
          <LinkedinTile />
          <GithubTile />
          <WebsiteTile />
        </div>
      </section>
    </ScreenMotion>
  );
}

/* ----------------------------------------------------------------- plan --- */

function Plan({ fixes }: { fixes: Fix[] }) {
  if (fixes.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-start justify-center py-6">
        <span className="grid size-10 place-items-center rounded-full bg-success-soft text-success">
          <Check className="size-5" strokeWidth={2.5} aria-hidden />
        </span>
        <p className="mt-3 font-medium">Everything is done</p>
        <p className="mt-1 text-sm text-ink-muted">
          Add a job ad to tailor your next application.
        </p>
      </div>
    );
  }
  const [next, ...later] = fixes;
  return (
    <>
      <div className="mt-4 rounded-2xl bg-sand p-4">
        <p className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span>Next · {next.label}</span>
          <span className="font-medium text-accent-strong">
            +{next.gain} points
          </span>
        </p>
        <p className="mt-1.5 leading-snug font-medium text-pretty">
          {next.fix}
        </p>
        <StartStep
          fix={next}
          className={`${btn.primary} mt-4 w-full justify-between`}
        >
          Start
          <ArrowRight className="size-4" aria-hidden />
        </StartStep>
      </div>
      {later.length > 0 ? (
        <ol className="mt-3 flex-1">
          {later.map((fix, index) => (
            <li key={fix.areaId}>
              <StartStep
                fix={fix}
                className="group -mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-ink/4 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full text-[11px] text-ink-muted tabular-nums ring-1 ring-ink/15">
                  {index + 2}
                </span>
                <span className="min-w-0 flex-1 text-sm leading-snug text-pretty">
                  {fix.fix}
                </span>
                <span className="shrink-0 text-sm text-ink-muted tabular-nums">
                  +{fix.gain}
                </span>
              </StartStep>
            </li>
          ))}
        </ol>
      ) : null}
    </>
  );
}

/* --------------------------------------------------------- applications --- */

const STEP_ICON: Record<NextStep["kind"], typeof Send> = {
  apply: Send,
  letter: FileText,
  interview: CalendarClock,
  schedule: CalendarClock,
  "follow-up": Mail,
  offer: Trophy,
};

function DateBlock({ when }: { when?: string }) {
  if (!when) {
    return (
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink/5 text-[11px] font-medium text-ink-muted uppercase">
        Now
      </span>
    );
  }
  const date = new Date(when.length === 10 ? `${when}T12:00:00` : when);
  return (
    <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-accent-soft leading-none text-accent-strong">
      <span className="text-[10px] font-medium uppercase">
        {date.toLocaleDateString("en-GB", { month: "short" })}
      </span>
      <span className="mt-0.5 text-[17px] font-medium">{date.getDate()}</span>
    </span>
  );
}

function Applications({ steps }: { steps: NextStep[] }) {
  const { jobAds } = useAppState();
  if (jobAds.length === 0) {
    return (
      <div className="mt-4 flex flex-col items-start rounded-2xl border border-dashed border-ink/20 p-5">
        <p className="font-medium">No applications yet</p>
        <p className="mt-1 text-sm text-ink-muted">
          Paste a job ad: Launchpad compares it with your CV, keeps the dates
          and tells you when to follow up.
        </p>
        <Link href="/jobs" className={`${btn.secondary} mt-4`}>
          Add a job ad
        </Link>
      </div>
    );
  }
  const stages = STATUSES.filter((status) => status.id !== "rejected");
  return (
    <>
      {/* Hairlines from the 1px gaps, so they hold in two rows or one. */}
      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line sm:grid-cols-4">
        {stages.map((status) => {
          const count = jobAds.filter((job) => job.status === status.id).length;
          return (
            <div key={status.id} className="bg-surface px-4 py-3">
              <dt className="flex items-center gap-1.5 text-xs text-ink-muted">
                <span
                  aria-hidden
                  className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[status.id]}`}
                />
                {status.label}
              </dt>
              <dd className="mt-1 text-2xl font-medium">{count}</dd>
            </div>
          );
        })}
      </dl>
      <h3 className="mt-5 text-xs font-medium text-ink-muted">Coming up</h3>
      {steps.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted">
          Nothing due. Follow-ups and interviews show here as they come.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {steps.slice(0, 3).map((step) => {
            const Icon = STEP_ICON[step.kind];
            return (
              <li key={`${step.jobId}-${step.kind}`}>
                <Link
                  href={`/jobs?ad=${step.jobId}`}
                  className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-ink/4 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <DateBlock when={step.when} />
                  <span className="min-w-0 flex-1 text-sm leading-snug">
                    {step.text}
                  </span>
                  <Icon
                    className="size-4 shrink-0 text-ink/30 group-hover:text-ink"
                    aria-hidden
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/* ------------------------------------------------------------ materials --- */

/** A material: a live preview of the thing itself, its name and its state. */
function Tile({
  href,
  title,
  status,
  tone = "neutral",
  children,
}: {
  href: string;
  title: string;
  status: string;
  tone?: "neutral" | "good" | "todo";
  children: ReactNode;
}) {
  // The preview can hold links of its own (the website), so the card's link
  // sits on the title and stretches over the whole card.
  return (
    <div
      className={`group relative flex flex-col overflow-hidden ${card} p-0! transition-shadow hover:ring-ink/25 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent`}
    >
      <div
        aria-hidden
        inert
        className="relative h-40 overflow-hidden border-b border-line bg-sand"
      >
        {children}
      </div>
      <div className="flex items-center gap-2 px-4 py-3.5">
        <span className="min-w-0 flex-1">
          <Link
            href={href}
            className="block text-sm font-medium outline-none after:absolute after:inset-0 after:content-['']"
          >
            {title}
          </Link>
          <span
            className={`block truncate text-sm ${
              tone === "good"
                ? "text-success"
                : tone === "todo"
                  ? "text-accent-strong"
                  : "text-ink-muted"
            }`}
          >
            {status}
          </span>
        </span>
        <ArrowUpRight
          className="size-4 shrink-0 text-ink/30 transition-colors group-hover:text-ink"
          aria-hidden
        />
      </div>
    </div>
  );
}

/** A frame that sits centred in a tile's preview and stops growing at 17rem. */
const previewFrame =
  "absolute top-4 left-1/2 w-[min(calc(100%-2rem),17rem)] -translate-x-1/2 overflow-hidden rounded-xl bg-surface shadow-lift";

function CvTile() {
  const { profile } = useAppState();
  const { options } = useCvPrefs();
  const score = checkCv(profile).score;
  const ready = score >= 85;
  return (
    <Tile
      href="/cv"
      title="CV"
      status={`ATS ${score}/100 · ${ready ? "ready to send" : score >= 70 ? "a few fixes away" : "needs work"}`}
      tone={ready ? "good" : "todo"}
    >
      {cvHasContent(profile) ? (
        <div
          className="absolute top-4 left-1/2 -translate-x-1/2 bg-white shadow-lift"
          style={{ width: 794 * 0.2, height: 1123 * 0.2 }}
        >
          <div
            className="pointer-events-none origin-top-left select-none"
            style={{ width: 794, padding: 60, transform: "scale(0.2)" }}
          >
            <CvDocument profile={profile} options={options} />
          </div>
        </div>
      ) : (
        <Empty
          icon={FileText}
          text={
            profile.fullName.trim()
              ? "Add your education, a project or a job to see your CV"
              : "Add your name to see your CV"
          }
        />
      )}
    </Tile>
  );
}

function LinkedinTile() {
  const { profile, linkedin, account } = useAppState();
  const { content } = useBannerContent();
  const fonts = useBannerFonts();
  const design = Math.min(linkedin.banner, BANNER_DESIGNS.length - 1);
  const done = linkedin.done.length;
  return (
    <Tile
      href="/linkedin"
      title="LinkedIn"
      status={`${done} of ${LINKEDIN_FIELDS.length} fields done`}
      tone={done === LINKEDIN_FIELDS.length ? "good" : "todo"}
    >
      <div className={previewFrame}>
        <BannerCanvas
          design={design}
          content={content}
          colour={linkedin.colour}
          fonts={fonts}
          label=""
        />
        <div className="relative px-3 pt-6 pb-3">
          <span className="absolute -top-5 left-3 grid size-10 place-items-center overflow-hidden rounded-full border-2 border-surface bg-ink text-[11px] font-medium text-paper">
            {account.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- a tiny preview of the student's own picture
              <img
                src={account.avatarUrl}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              profile.fullName
                .split(/\s+/)
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
            )}
          </span>
          <p className="truncate text-[11px] font-medium">
            {profile.fullName || "Your name"}
          </p>
          <p className="truncate text-[10px] text-ink-muted">
            {profile.headline || "Your headline"}
          </p>
        </div>
      </div>
    </Tile>
  );
}

function GithubTile() {
  const state = useAppState();
  const connected = state.github.connection !== null;
  const scanned = Boolean(state.github.scannedAt);
  // The same counts as the GitHub screen (lib/state/github-selectors.ts).
  const counts = repoCounts(state);
  const audit = { averageScore: counts.averageScore };
  const colour = { good: "bg-success", fair: "bg-accent", weak: "bg-danger" };
  const buckets = HEALTH_BANDS.map((band) => ({
    label: band.label,
    count: counts.bands[band.id],
    colour: colour[band.id],
  }));
  const total = counts.total;
  const toImprove = counts.stages["to-improve"];
  return (
    <Tile
      href="/github"
      title="GitHub"
      status={
        !connected
          ? "Not connected"
          : !scanned
            ? "Not checked yet"
            : toImprove
              ? `${toImprove} ${toImprove === 1 ? "repo" : "repos"} to improve`
              : `${total} ${total === 1 ? "repo" : "repos"} checked`
      }
      tone={
        !connected || !scanned
          ? "todo"
          : audit.averageScore >= 80
            ? "good"
            : "neutral"
      }
    >
      {connected && scanned && total > 0 ? (
        <div
          className={`${previewFrame} bottom-4 flex flex-col justify-end p-4`}
        >
          <p className="flex items-baseline gap-2">
            <span className="text-2xl font-medium">{audit.averageScore}</span>
            <span className="text-[11px] text-ink-muted">
              average repository health
            </span>
          </p>
          {/* One whole split into three: a thin segmented bar, figures beside. */}
          <div className="mt-2 flex h-2 shrink-0 gap-0.5">
            {buckets
              .filter((bucket) => bucket.count > 0)
              .map((bucket) => (
                <span
                  key={bucket.label}
                  className={`h-full rounded-full ${bucket.colour}`}
                  style={{ flexGrow: bucket.count, flexBasis: 0 }}
                />
              ))}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-ink-muted">
            {buckets.map((bucket) => (
              <li key={bucket.label} className="flex items-center gap-1">
                <span
                  aria-hidden
                  className={`size-1.5 rounded-full ${bucket.colour}`}
                />
                {bucket.label} <span className="text-ink">{bucket.count}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Empty
          icon={GitBranch}
          text={
            connected
              ? "Check your repositories"
              : "Connect your GitHub account"
          }
        />
      )}
    </Tile>
  );
}

/** The scale that makes a `base`-pixel-wide page fill the element's width. */
function useFitScale(base: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.2);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth) setScale(element.clientWidth / base);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [base]);
  return [ref, scale] as const;
}

function WebsiteTile() {
  const { profile, account, website } = useAppState();
  const [viewport, scale] = useFitScale(1280);
  return (
    <Tile
      href="/website"
      title="Website"
      status={
        website.published
          ? "Published · live at your link"
          : "Draft · only you can see it"
      }
      tone={website.published ? "good" : "todo"}
    >
      {cvHasContent(profile) ? (
        <div className={previewFrame}>
          <div className="flex h-5 items-center gap-1 border-b border-line bg-paper px-2">
            {[0, 1, 2].map((dot) => (
              <span key={dot} className="size-1.5 rounded-full bg-ink/15" />
            ))}
          </div>
          <div ref={viewport} className="h-36 overflow-hidden">
            <div
              className="pointer-events-none origin-top-left select-none [&_*]:animate-none!"
              style={{ width: 1280, transform: `scale(${scale})` }}
            >
              <Site
                template={website.template}
                data={siteData(profile, account.avatarUrl)}
                accent={website.colour}
                idPrefix="home-"
              />
            </div>
          </div>
        </div>
      ) : (
        <Empty
          icon={ArrowUpRight}
          text={
            profile.fullName.trim()
              ? "Add your education, a project or a job to see your site"
              : "Add your name to see your site"
          }
        />
      )}
    </Tile>
  );
}

function Empty({ icon: Icon, text }: { icon: typeof Send; text: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-ink-muted">
      <span className="grid size-10 place-items-center rounded-full bg-surface ring-1 ring-line">
        <Icon className="size-4.5" aria-hidden />
      </span>
      {text}
    </div>
  );
}
