import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { ArticleSchema } from "@/components/seo/article-schema";
import { ChartFigure } from "@/components/seo/chart-figure";
import { HubLinks } from "@/components/seo/hub-links";
import { HubSources } from "@/components/seo/hub-sources";
import { AuthorByline } from "@/components/shared/author-byline";
import { PageHeader } from "@/components/shared/page-header";
import { PageMeta } from "@/components/shared/page-meta";
import { Section } from "@/components/shared/section";
import { tierKey } from "@/lib/constants/case-words";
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
  categoryNouns,
  categoryTableAnswer,
  categoryTableCaption,
  hubLinkRow,
  hubSources,
  proseLabelWithArticle,
} from "@/lib/seo/hub-figures";
import { CLOSING_FEE_NOTE } from "@/lib/seo/statistics";
import { PAGE_WIDTH, STANDALONE_LINK } from "@/lib/utils/styles";
import { PopularPages } from "@/components/seo/popular-pages";
import { HubNextStep } from "@/components/seo/guide-and-compare-line";
import { DIVORCE_COURT_FACTS, NOT_PLEA_OR_TRIAL } from "@/lib/next-steps";
import type { FaqLink } from "@/lib/types/category";
import { topTrafficPages } from "@/lib/top-traffic";

interface PageProps {
  params: Promise<{ category: string }>;
}

const FIRST_LINK: Readonly<Record<string, FaqLink>> = {
  divorce: { href: DIVORCE_COURT_FACTS.href, label: DIVORCE_COURT_FACTS.title },
  dui: NOT_PLEA_OR_TRIAL,
  "personal-injury": {
    href: "/settlement-estimator",
    label: "Already have a settlement amount? See what is left after the fee and costs",
  },
};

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

  const rows = categoryHubFigures(categoryInfo.slug);
  const lead = categoryLead(categoryInfo, rows);
  const dateRecord = latestFamily(categoryHubDateKeys(categoryInfo.slug));
  const chart = categoryChart(categoryInfo);

  const firstLink = FIRST_LINK[categoryInfo.slug];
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

      <DisclaimerNote />

      <div className={`${PAGE_WIDTH} pb-16`}>
        <PageHeader
          breadcrumbs={[
            { name: "Home", href: "/" },
            { name: `${categoryInfo.displayName} Cost`, href: `/category/${categoryInfo.slug}` },
          ]}
          title={`${categoryInfo.displayName} Cost by State`}
          lead={lead}
        />

        {firstLink && (
          <p className="mt-3">
            <Link href={firstLink.href} className={STANDALONE_LINK}>
              {firstLink.label}
            </Link>
          </p>
        )}

        <div className="mt-6 max-w-4xl">
          <HubLinks
            rows={rows.map((row) => ({ ...hubLinkRow(row, row.stateName), labelHref: row.href ?? `${row.stateHref}#${row.categorySlug}` }))}
            labelHeader="State"
            caption={`${categoryTableCaption(categoryInfo)}. States in alphabetical order; the amount on each row is the moderate-complexity median.`}
          />
          <p className="mt-3 max-w-note text-sm text-slate-600">
            {`In this table, ${tierKey(categoryInfo.slug)}${categoryInfo.slug === "real-estate" ? ` ${CLOSING_FEE_NOTE}` : ""}`}
          </p>
        </div>

        <p className="mt-8 max-w-read text-base text-slate-700">
          Compare estimated {categoryNouns(categoryInfo)} across{" "}
          {allOrSomeStates(rows, "the District of Columbia")}.
        </p>
        <PageMeta
          updated={dateRecord}
          byline={<AuthorByline lastUpdated={null} />}
          className="mt-3"
        />

        <Section id="by-state" heading={`How much does ${proseLabelWithArticle(categoryInfo)} cost in each state?`}>
          <p className="max-w-read text-base text-slate-700">{categoryTableAnswer(categoryInfo, rows)}</p>
        </Section>

        <Section id="highest-lowest" heading={categoryExtremesQuestion(categoryInfo)}>
          <p className="max-w-read text-base text-slate-700">{categoryExtremesAnswer(categoryInfo, rows)}</p>
          {chart && <ChartFigure chart={chart} className="mt-8 max-w-4xl" />}
        </Section>

        <Section id="hourly" heading={categoryHourlyQuestion(categoryInfo)}>
          <p className="max-w-read text-base text-slate-700">{categoryHourlyAnswer(categoryInfo, rows)}</p>
        </Section>

        <PopularPages
          className="mt-16"
          heading={`Popular ${categoryInfo.displayName} cost pages`}
          intro={`${categoryInfo.displayName} cost estimates ranked by page views.`}
          pages={popular}
        />

        <HubSources groups={hubSources(rows)} scope="each state" />

        <HubNextStep className="mt-16" />
      </div>
    </div>
  );
}
