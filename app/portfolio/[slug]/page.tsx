import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Site } from "@/components/sites";
import { publicPortfolio } from "@/lib/server/portfolio";

/*
 * A student's public portfolio: /portfolio/<name>-<number>. It shows only
 * after they press Publish in Launchpad (Website screen); otherwise, and
 * for addresses that do not exist, it is a real 404. The lookup is cached
 * (lib/server/portfolio.ts) and runs before anything is sent, so the
 * status is right.
 */

type Props = { params: Promise<{ slug: string }> };

/** Render the whole page before sending it, so a missing one is a 404. */
export const instant = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const portfolio = await publicPortfolio(slug);
  if (!portfolio) return { title: "Portfolio not found" };
  const { data } = portfolio;
  const title = data.headline ? `${data.name} · ${data.headline}` : data.name;
  const description =
    data.summary.slice(0, 160) ||
    `${data.name}'s portfolio: projects, experience and skills.`;
  return {
    title: { absolute: title },
    description,
    openGraph: { title, description, type: "profile" },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const portfolio = await publicPortfolio(slug);
  if (!portfolio) notFound();
  return (
    <main id="main" data-theme="light" className="min-h-screen bg-paper">
      <Site
        template={portfolio.template}
        data={portfolio.data}
        accent={portfolio.colour}
      />
    </main>
  );
}
