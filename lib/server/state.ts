import type { Prisma } from "@/generated/prisma/client";
import { withoutBlankEntries } from "@/lib/core/entries";
import { flagSetting, onboardingVariant } from "@/lib/core/experiments";
import {
  DEFAULT_SCAN_SETTINGS,
  type RepoFileFacts,
  type RepoProposal,
  type RepoSummary,
  type ScanSettings,
} from "@/lib/core/github/types";
import type { ExperienceLevel, Profile } from "@/lib/core/types";
import {
  ACCENT_COLOURS,
  type DocType,
  docSpecs,
  LINKEDIN_FIELDS,
  type LinkedinField,
  WEBSITE_TEMPLATES,
  type WebsiteTemplate,
} from "@/lib/state/catalog";
import { emptyState } from "@/lib/state/empty";
import { evaluation } from "@/lib/state/selectors";
import type {
  AppState,
  ApplyRun,
  ChangeStatus,
  PlatformValues,
  StatePatch,
  UploadedDoc,
  WorkMode,
} from "@/lib/state/types";
import { toAiSettings } from "./ai/keys";
import type { SessionUser } from "./auth";
import { db } from "./db";
import { ensurePortfolioSlug } from "./portfolio-slug";
import {
  applicationEventsSchema,
  linkedinAiSchema,
  patchSchema,
  uuidOr,
} from "./validate";

const WORK_MODES = new Set<string>(["remote", "hybrid", "onsite"]);

/*
 * The student's data: read from Postgres into the app's state, and written
 * back slice by slice. Every query is scoped to the signed-in user's id.
 */

type Tx = Prisma.TransactionClient;

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const str = (value: unknown) => (typeof value === "string" ? value : "");
const strings = (value: unknown) =>
  Array.isArray(value) ? value.filter((v) => typeof v === "string") : [];

/** The first visit after signing up creates the user and their profile. */
export async function ensureUser(user: SessionUser) {
  await db().user.upsert({
    where: { id: user.id },
    create: {
      id: user.id,
      email: user.email,
      profile: { create: { emailPublic: user.email } },
    },
    update: {},
  });
}

export function toProfile(
  row: Prisma.ProfileGetPayload<{
    include: {
      experiences: true;
      projects: true;
      educations: true;
      skills: true;
      certifications: true;
      languages: true;
    };
  }> | null,
  email: string,
): Profile {
  if (!row) return emptyState(email).profile;
  const links = record(row.links);
  const byPosition = <T extends { position: number }>(items: T[]) =>
    [...items].sort((a, b) => a.position - b.position);
  return {
    fullName: row.fullName,
    headline: row.headline,
    summary: row.summary,
    location: row.location,
    email: row.emailPublic || email,
    phone: row.phone,
    links: {
      ...(str(links.github) ? { github: str(links.github) } : {}),
      ...(str(links.linkedin) ? { linkedin: str(links.linkedin) } : {}),
      ...(str(links.website) ? { website: str(links.website) } : {}),
    },
    targetRole: row.targetRole,
    experienceLevel: row.experienceLevel as ExperienceLevel,
    experiences: byPosition(row.experiences).map((item) => ({
      id: item.id,
      company: item.company,
      title: item.title,
      location: item.location,
      start: item.startDate,
      end: item.endDate,
      bullets: item.bullets,
    })),
    projects: byPosition(row.projects).map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      tech: item.tech,
      ...(item.repoUrl ? { repoUrl: item.repoUrl } : {}),
      ...(item.liveUrl ? { liveUrl: item.liveUrl } : {}),
      bullets: item.bullets,
    })),
    educations: byPosition(row.educations).map((item) => ({
      id: item.id,
      school: item.school,
      degree: item.degree,
      field: item.field,
      start: item.startDate,
      end: item.endDate,
      ...(item.grade ? { grade: item.grade } : {}),
    })),
    skills: byPosition(row.skills).map((item) => ({
      name: item.name,
      category: item.category,
    })),
    languages: byPosition(row.languages).map((item) => ({
      name: item.name,
      level: item.level,
    })),
    certifications: byPosition(row.certifications).map((item) => ({
      id: item.id,
      name: item.name,
      issuer: item.issuer,
      date: item.date,
    })),
  };
}

export function toRepoSummary(
  row: Prisma.GithubRepoGetPayload<object>,
  owner: string,
): RepoSummary {
  return {
    name: row.name,
    owner,
    description: row.description,
    topics: row.topics,
    language: row.language,
    stars: row.stars,
    isFork: row.isFork,
    isArchived: row.isArchived,
    isPrivate: row.isPrivate,
    isEmpty: row.isEmpty,
    defaultBranch: row.defaultBranch,
    homepage: row.homepage,
    license: row.license,
    createdAt: row.repoCreatedAt.toISOString(),
    pushedAt: row.lastPushedAt?.toISOString() ?? null,
    sizeKb: row.sizeKb,
    files: record(row.files) as unknown as RepoFileFacts,
  };
}

export function toProposal(
  row: Prisma.GithubChangeGetPayload<object>,
): RepoProposal {
  const value = record(row.newValue);
  return {
    name: row.repoName ?? "",
    status: row.status,
    description: str(value.description),
    topics: strings(value.topics),
    readme: str(value.readme),
    ...(str(value.homepage) ? { homepage: str(value.homepage) } : {}),
    confidence: row.confidence ?? "low",
    reasoning: str(value.reasoning),
    unknowns: strings(value.unknowns),
    generatedAt: row.updatedAt.toISOString(),
    model: row.model ?? "",
    ...(row.appliedAt ? { applied: { at: row.appliedAt.toISOString() } } : {}),
    ...(row.error ? { error: row.error } : {}),
  };
}

const BIO_STATUS: Record<string, ChangeStatus> = {
  applied: "applied",
  skipped: "skipped",
};

export async function loadState(user: SessionUser): Promise<AppState> {
  await ensureUser(user);
  const row = await db().user.findUniqueOrThrow({
    where: { id: user.id },
    include: {
      profile: {
        include: {
          experiences: true,
          projects: true,
          educations: true,
          skills: true,
          certifications: true,
          languages: true,
        },
      },
      githubConnection: true,
      aiKeys: { orderBy: { createdAt: "asc" } },
      githubRepos: { orderBy: { lastPushedAt: "desc" } },
      githubChanges: { orderBy: { updatedAt: "desc" } },
      jobAds: {
        orderBy: { createdAt: "desc" },
        include: {
          documents: {
            where: { type: "cover_letter", mode: "tailored" },
            orderBy: { updatedAt: "desc" },
            take: 1,
          },
        },
      },
      documents: {
        where: { type: "cover_letter", mode: "generic" },
        orderBy: { updatedAt: "desc" },
        take: 1,
      },
      uploadedFiles: true,
      website: true,
      linkedinStudio: true,
      evaluations: { orderBy: { createdAt: "desc" }, take: 30 },
    },
  });

  const base = emptyState(row.email);
  const connection = row.githubConnection;
  const login = connection?.username ?? "";
  const bioChange = row.githubChanges.find(
    (change) => change.target === "profile" && change.field === "bio",
  );
  const website = row.website;
  const studio = row.linkedinStudio;

  // Every onboarded student has a public address, made once.
  const slug =
    website?.slug ??
    (row.onboardingDone
      ? await ensurePortfolioSlug(
          user.id,
          row.profile?.fullName ?? "",
          row.email,
        )
      : null);
  // The profile picture, kept for the public page (no session there).
  if (user.avatarUrl !== undefined && user.avatarUrl !== row.avatarUrl) {
    await db()
      .user.update({
        where: { id: user.id },
        data: { avatarUrl: user.avatarUrl },
      })
      .catch(() => {});
  }

  return {
    ...base,
    onboarded: row.onboardingDone,
    experiments: {
      onboardingLength: onboardingVariant(
        user.id,
        row.createdAt,
        flagSetting(process.env.EXPERIMENT_ONBOARDING_LENGTH),
      ),
    },
    account: { email: row.email, avatarUrl: user.avatarUrl ?? null },
    profile: toProfile(row.profile, row.email),
    sources: {
      linkedin: record(record(row.platformValues).linkedin) as PlatformValues,
      github: connection
        ? {
            fullName: connection.name ?? undefined,
            headline: connection.bio ?? undefined,
            location: connection.location ?? undefined,
          }
        : {},
    },
    github: {
      connection: connection
        ? {
            login,
            name: connection.name,
            bio: connection.bio,
            location: connection.location,
            scopes: strings(connection.grantedPermissions),
          }
        : null,
      scannedAt: connection?.lastScanAt?.toISOString() ?? null,
      settings: {
        ...DEFAULT_SCAN_SETTINGS,
        ...(record(connection?.scanSettings) as Partial<ScanSettings>),
      },
      repos: row.githubRepos.map((repo) => toRepoSummary(repo, login)),
      proposals: Object.fromEntries(
        row.githubChanges
          .filter((change) => change.target === "repo" && change.repoName)
          .map((change) => [change.repoName as string, toProposal(change)]),
      ),
      bio: (bioChange && BIO_STATUS[bioChange.status]) || "proposed",
      runs: (Array.isArray(connection?.runs)
        ? connection.runs
        : []) as unknown as ApplyRun[],
    },
    linkedin: studio
      ? {
          done: studio.doneFields.filter((field): field is LinkedinField =>
            (LINKEDIN_FIELDS as readonly string[]).includes(field),
          ),
          banner: studio.bannerStyle,
          colour: studio.bannerColour,
        }
      : base.linkedin,
    linkedinAi: linkedinAiSchema.safeParse(studio?.aiTexts).data ?? null,
    ai: toAiSettings(row.aiChoice, row.aiKeys),
    coverLetter: str(record(row.documents[0]?.content).text),
    jobAds: row.jobAds.map((ad) => ({
      id: ad.id,
      company: ad.company,
      title: ad.title,
      text: ad.rawText,
      addedOn: ad.createdAt.toISOString(),
      tailored: ad.tailored,
      url: ad.url ?? "",
      status: ad.status,
      location: ad.location,
      workMode: WORK_MODES.has(ad.workMode ?? "")
        ? (ad.workMode as WorkMode)
        : null,
      salary: ad.salary,
      contact: ad.contact,
      notes: ad.notes,
      prepNotes: ad.prepNotes,
      deadline: ad.deadline?.toISOString().slice(0, 10) ?? null,
      appliedOn: ad.appliedOn?.toISOString().slice(0, 10) ?? null,
      interviewAt: ad.interviewAt?.toISOString() ?? null,
      events: applicationEventsSchema.safeParse(ad.events).data ?? [],
      ...(ad.documents[0]
        ? { letter: str(record(ad.documents[0].content).text) }
        : {}),
    })),
    website: website
      ? {
          template: (WEBSITE_TEMPLATES.some((t) => t.id === website.template)
            ? website.template
            : "minimal") as WebsiteTemplate,
          colour: str(record(website.colors).accent) || ACCENT_COLOURS[0],
          subdomain: website.subdomain ?? "",
          published: website.published,
          slug,
        }
      : { ...base.website, slug },
    documents: Object.fromEntries(
      row.uploadedFiles
        .filter((file) => docSpecs.some((spec) => spec.type === file.type))
        .map((file): [DocType, UploadedDoc] => [
          file.type as DocType,
          {
            name: file.originalName,
            standardName: file.standardName,
            mimeType: file.mimeType,
            size: file.sizeBytes,
            originalSize: file.originalSizeBytes,
            uploadedAt: file.updatedAt.toISOString(),
          },
        ]),
    ),
    nonEu: row.nonEu,
    plan: row.plan === "free" ? "free" : "pro",
    billing: {
      available: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
      hasAccount: Boolean(row.stripeCustomerId),
      status: row.subscriptionStatus,
      periodEnd: row.currentPeriodEnd?.toISOString() ?? null,
      cancelAtPeriodEnd: row.cancelAtPeriodEnd,
    },
    history: [...row.evaluations].reverse().map((item) => ({
      at: item.createdAt.toISOString(),
      score: item.totalScore,
    })),
  };
}

/* --------------------------------------------------------------- save --- */

async function saveProfile(tx: Tx, userId: string, profile: Profile) {
  const fields = {
    fullName: profile.fullName,
    headline: profile.headline,
    summary: profile.summary,
    location: profile.location,
    emailPublic: profile.email,
    phone: profile.phone,
    links: profile.links,
    targetRole: profile.targetRole,
    experienceLevel: profile.experienceLevel,
  };
  await tx.profile.upsert({
    where: { userId },
    create: { userId, ...fields },
    update: fields,
  });

  // Lists are saved as a whole, in the order shown.
  const where = { where: { userId } };
  await Promise.all([
    tx.experience.deleteMany(where),
    tx.project.deleteMany(where),
    tx.education.deleteMany(where),
    tx.skill.deleteMany(where),
    tx.language.deleteMany(where),
    tx.certification.deleteMany(where),
  ]);
  await tx.experience.createMany({
    data: profile.experiences.map((item, position) => ({
      id: uuidOr(item.id),
      userId,
      company: item.company,
      title: item.title,
      location: item.location,
      startDate: item.start,
      endDate: item.end,
      bullets: item.bullets,
      position,
    })),
  });
  await tx.project.createMany({
    data: profile.projects.map((item, position) => ({
      id: uuidOr(item.id),
      userId,
      name: item.name,
      description: item.description,
      tech: item.tech,
      repoUrl: item.repoUrl || null,
      liveUrl: item.liveUrl || null,
      bullets: item.bullets,
      position,
    })),
  });
  await tx.education.createMany({
    data: profile.educations.map((item, position) => ({
      id: uuidOr(item.id),
      userId,
      school: item.school,
      degree: item.degree,
      field: item.field,
      startDate: item.start,
      endDate: item.end,
      grade: item.grade || null,
      position,
    })),
  });
  await tx.skill.createMany({
    data: profile.skills.map((item, position) => ({
      userId,
      name: item.name,
      category: item.category,
      position,
    })),
    skipDuplicates: true,
  });
  await tx.language.createMany({
    data: profile.languages.map((item, position) => ({
      userId,
      name: item.name,
      level: item.level,
      position,
    })),
  });
  await tx.certification.createMany({
    data: profile.certifications.map((item, position) => ({
      id: uuidOr(item.id),
      userId,
      name: item.name,
      issuer: item.issuer,
      date: item.date,
      position,
    })),
  });
}

/** The generic letter, or the one tailored to a job ad. */
async function saveLetter(
  tx: Tx,
  userId: string,
  text: string,
  jobAdId: string | null,
) {
  const mode = jobAdId ? "tailored" : "generic";
  const existing = await tx.document.findFirst({
    where: { userId, type: "cover_letter", mode, jobAdId },
    orderBy: { updatedAt: "desc" },
  });
  if (existing) {
    await tx.document.update({
      where: { id: existing.id },
      data: { content: { text } },
    });
  } else if (text.trim()) {
    await tx.document.create({
      data: { userId, type: "cover_letter", mode, jobAdId, content: { text } },
    });
  }
}

export class SaveError extends Error {}

/**
 * Saves what changed. Each slice replaces what is stored for it, inside one
 * transaction, so a failed save leaves the previous version intact.
 */
export async function saveState(user: SessionUser, input: unknown) {
  const parsed = patchSchema.safeParse(input);
  if (!parsed.success) {
    throw new SaveError(
      "Some of the data could not be saved: it was not in the expected shape.",
    );
  }
  const patch = parsed.data as StatePatch;
  const userId = user.id;
  await ensureUser(user);

  try {
    await db().$transaction(async (tx) => {
      const userFields: Prisma.UserUpdateInput = {};
      if (patch.onboarded !== undefined)
        userFields.onboardingDone = patch.onboarded;
      if (patch.nonEu !== undefined) userFields.nonEu = patch.nonEu;
      if (patch.sources) {
        // GitHub's values come from GitHub itself; only LinkedIn is typed in.
        userFields.platformValues = { linkedin: patch.sources.linkedin };
      }
      if (Object.keys(userFields).length > 0) {
        await tx.user.update({ where: { id: userId }, data: userFields });
      }

      if (patch.profile) {
        await saveProfile(tx, userId, withoutBlankEntries(patch.profile));
      }

      if (patch.linkedin) {
        const fields = {
          doneFields: patch.linkedin.done,
          bannerStyle: patch.linkedin.banner,
          bannerColour: patch.linkedin.colour,
        };
        await tx.linkedinStudio.upsert({
          where: { userId },
          create: { userId, ...fields },
          update: fields,
        });
      }

      if (patch.coverLetter !== undefined) {
        await saveLetter(tx, userId, patch.coverLetter, null);
      }

      if (patch.jobAds) {
        const ads = patch.jobAds.map((ad) => ({ ...ad, id: uuidOr(ad.id) }));
        await tx.jobAd.deleteMany({
          where: { userId, id: { notIn: ads.map((ad) => ad.id) } },
        });
        for (const ad of ads) {
          const data = {
            company: ad.company,
            title: ad.title,
            rawText: ad.text,
            tailored: ad.tailored,
            url: ad.url || null,
            status: ad.status,
            location: ad.location,
            workMode: ad.workMode,
            salary: ad.salary,
            contact: ad.contact,
            notes: ad.notes,
            prepNotes: ad.prepNotes,
            // Dates are calendar days: stored as midnight UTC.
            deadline: ad.deadline ? new Date(`${ad.deadline}T00:00:00Z`) : null,
            appliedOn: ad.appliedOn
              ? new Date(`${ad.appliedOn}T00:00:00Z`)
              : null,
            interviewAt: ad.interviewAt ? new Date(ad.interviewAt) : null,
            events: ad.events as unknown as Prisma.InputJsonValue,
          };
          // updateMany keeps the write inside this user's rows.
          const { count } = await tx.jobAd.updateMany({
            where: { id: ad.id, userId },
            data,
          });
          if (count === 0) {
            await tx.jobAd.create({ data: { id: ad.id, userId, ...data } });
          }
          if (ad.letter !== undefined) {
            await saveLetter(tx, userId, ad.letter, ad.id);
          }
        }
      }

      if (patch.website) {
        const subdomain = patch.website.subdomain.trim().toLowerCase();
        const fields = {
          template: patch.website.template,
          colors: { accent: patch.website.colour },
          subdomain: subdomain || null,
          published: patch.website.published,
          publishedAt: patch.website.published ? new Date() : null,
        };
        await tx.website.upsert({
          where: { userId },
          create: { userId, ...fields },
          update: fields,
        });
      }
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new SaveError(
        "That website address is already taken. Pick another one.",
      );
    }
    throw error;
  }

  return recordEvaluation(user);
}

/**
 * Keeps the readiness history: a new row whenever the score changes.
 * Returns the history so the browser can show it.
 */
export async function recordEvaluation(user: SessionUser) {
  const state = await loadState(user);
  const result = evaluation(state);
  const last = state.history[state.history.length - 1];
  if (!last || last.score !== result.total) {
    await db().evaluation.create({
      data: {
        userId: user.id,
        totalScore: result.total,
        areaScores: result.areas.map(({ id, points, max }) => ({
          id,
          points,
          max,
        })),
        topFixes: result.topFixes.map(({ areaId, fix, gain }) => ({
          areaId,
          fix,
          gain,
        })),
      },
    });
    return [
      ...state.history,
      { at: new Date().toISOString(), score: result.total },
    ];
  }
  return state.history;
}
