import { randomInt } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { portfolioBase, portfolioSlug } from "@/lib/sites/slug";
import { db } from "./db";

/*
 * Making each student's public address (/portfolio/<slug>). Kept apart
 * from the page loader (portfolio.ts) so state.ts can use it.
 */

/** The cache tag of one student's public page (see app/actions/state.ts). */
export const portfolioTag = (userId: string) => `portfolio-${userId}`;

/**
 * The student's address, made on first need. A taken address (two Ada
 * Lovelaces, same number) makes the database refuse it: then another number.
 */
export async function ensurePortfolioSlug(
  userId: string,
  fullName: string,
  email: string,
): Promise<string> {
  const existing = await db().website.findUnique({
    where: { userId },
    select: { slug: true },
  });
  if (existing?.slug) return existing.slug;

  const base = portfolioBase(fullName, email);
  for (let attempt = 0; attempt < 12; attempt++) {
    // Four digits first; six once four keep colliding.
    const slug = portfolioSlug(base, randomInt, attempt < 8 ? 4 : 6);
    try {
      const row = await db().website.upsert({
        where: { userId },
        create: { userId, slug },
        // Another request may have set one meanwhile: keep that one.
        update: {},
        select: { slug: true },
      });
      if (row.slug) return row.slug;
      await db().website.update({ where: { userId }, data: { slug } });
      return slug;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        continue;
      }
      throw error;
    }
  }
  throw new Error("Could not find a free portfolio address.");
}
