import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { lowerKeepAcronyms } from "@/lib/utils/format";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { ArticleSchema } from "@/components/seo/article-schema";
import { ChartFigure } from "@/components/seo/chart-figure";
import { HubLinks } from "@/components/seo/hub-links";
import { HubSources } from "@/components/seo/hub-sources";
import { AuthorByline } from "@/components/shared/author-byline";
import { UpdatedBadge } from "@/components/shared/updated-badge";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/constants/categories";
import { categoryHubDateKeys, latestFamily } from "@/lib/content-dates";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { categoryChart, chartImage, chartPath } from "@/lib/seo/charts";
import {
  allOrSomeStates,
  categoryDescription,
  categoryExtremesAnswer,
  categoryExtremesQuestion,
  categoryHourlyAnswer,
  categoryHourlyQuestion,
  categoryHubFigures,
  categoryLead,
  categoryTableAnswer,
  hubLinkRow,
  hubSources,
  proseLabelWithArticle,
  unlinkedRowsNote,
} from "@/lib/seo/hub-figures";
import { CLOSING_FEE_NOTE } from "@/lib/seo/statistics";
import { FOCUS_RING } from "@/lib/utils/styles";
import { PopularPages } from "@/components/seo/popular-pages";
import { GuideAndCompareLine } from "@/components/seo/guide-and-compare-line";
import { topTrafficPages } from "@/lib/top-traffic";

interface PageProps {
  params: Promise<{ category: string }>;
}

export async function generateStaticParams() {
  return CATEGORIES.map((category) => ({ category: category.slug }));
}

export const revalidate = 604800; // 7 days
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category: categorySlug } = await params;
  const categoryInfo = CATEGORY_MAP.get(categorySlug);
  if (!categoryInfo) return { title: "Not Found", robots: { index: false, follow: false } };

  const chart = categoryChart(categoryInfo);
  return buildMeta({
    title: `${categoryInfo.displayName} Cost by State`,
    description: categoryDescription(categoryInfo, categoryHubFigures(categoryInfo.slug)),
    path: `/category/${categoryInfo.slug}`,
    image: chart ? chartImage(chart) : undefined,
  });
}

export default async function CategoryHubPage({ params }: PageProps) {
  const { category: categorySlug } = await params;
  const categoryInfo = CATEGORY_MAP.get(categorySlug);
  if (!categoryInfo) notFound();

  // T09: every state is listed; hubLinkRow links only pages that pass hasUniqueData.
  const rows = categoryHubFigures(categoryInfo.slug);
  const unlinked = unlinkedRowsNote(rows);
  const lead = categoryLead(categoryInfo, rows);
  const dateRecord = latestFamily(categoryHubDateKeys(categoryInfo.slug));
  const chart = categoryChart(categoryInfo);

  const popular = topTrafficPages({ categorySlug: categoryInfo.slug, limit: 3 });

  return (
    <div>
      <ArticleSchema
        headline={`${categoryInfo.displayName} Cost by State`}
        description={lead}
        url={`${CANONICAL_ORIGIN}/category/${categoryInfo.slug}`}
        dateModified={dateRecord?.date ?? null}
        image={chart ? `${CANONICAL_ORIGIN}${chartPath(chart)}` : undefined}
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", href: "/" },
          { name: `${categoryInfo.displayName} Cost`, href: `/category/${categoryInfo.slug}` },
        ]}
      />

      <section className="bg-gradient-to-b from-teal-50 to-white py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <DisclaimerNote />

          <Breadcrumbs
            className="mt-8 mb-4"
            items={[
              { name: "Home", href: "/" },
              { name: `${categoryInfo.displayName} Cost`, href: `/category/${categoryInfo.slug}` },
            ]}
          />

          <UpdatedBadge record={dateRecord} style="day" />
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {categoryInfo.displayName} Cost by State
          </h1>
          <p className="mt-3 max-w-3xl text-lg text-slate-600">
            Compare estimated {lowerKeepAcronyms(categoryInfo.displayName)} costs across{" "}
            {allOrSomeStates(rows, "the District of Columbia")}. {lead}
          </p>
          <AuthorByline lastUpdated={dateRecord?.date ?? null} basis={dateRecord?.basis} className="mt-6" />
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <PopularPages
            className="mb-10"
            heading={`Popular ${categoryInfo.displayName} cost pages`}
            intro={`${categoryInfo.displayName} cost estimates ranked by page views.`}
            pages={popular}
          />
          <h2 className="text-xl font-semibold text-slate-900">
            How much does {proseLabelWithArticle(categoryInfo)} cost in each state?
          </h2>
          <p className="mt-2 mb-4 text-slate-700">{categoryTableAnswer(categoryInfo, rows)}</p>
          <HubLinks
            rows={rows.map((row) => hubLinkRow(row, row.stateName))}
            labelHeader="State"
            caption={`Estimated cost of ${proseLabelWithArticle(categoryInfo)} by state and complexity`}
          />
          {categoryInfo.slug === "real-estate" && (
            <p className="mt-3 text-xs text-slate-600">{CLOSING_FEE_NOTE}</p>
          )}
          {unlinked && <p className="mt-3 text-xs text-slate-600">{unlinked}</p>}

          <GuideAndCompareLine className="mt-6" />

          <div className="mt-8">
            <Link
              href="/"
              className={`py-3 text-sm font-medium text-teal-700 hover:text-teal-800 ${FOCUS_RING} rounded-sm`}
            >
              ← Calculate your own estimate
            </Link>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="mx-auto max-w-5xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{categoryExtremesQuestion(categoryInfo)}</h2>
            <p className="mt-2 text-slate-700">{categoryExtremesAnswer(categoryInfo, rows)}</p>
            {chart && <ChartFigure chart={chart} className="mt-6" />}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{categoryHourlyQuestion(categoryInfo)}</h2>
            <p className="mt-2 text-slate-700">{categoryHourlyAnswer(categoryInfo, rows)}</p>
          </div>
        </div>
      </section>

      <HubSources groups={hubSources(rows)} scope="each state" />

      <section className="py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Disclaimer id="disclaimer" />
        </div>
      </section>
    </div>
  );
}
