import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { ArticleSchema } from "@/components/seo/article-schema";
import { ChartFigure } from "@/components/seo/chart-figure";
import { HubComparisonTable } from "@/components/seo/hub-comparison-table";
import { HubLinks } from "@/components/seo/hub-links";
import { HubSources } from "@/components/seo/hub-sources";
import { AuthorByline } from "@/components/shared/author-byline";
import { UpdatedBadge } from "@/components/shared/updated-badge";
import { STATES, STATE_BY_SLUG } from "@/lib/constants/states";
import { latestFamily, stateHubDateKeys } from "@/lib/content-dates";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { chartImage, chartPath, stateChart } from "@/lib/seo/charts";
import {
  CASE_EXPENSE_NOTE,
  hubLinkRow,
  hubSources,
  isCaseExpense,
  missingMattersNote,
  stateComparisonAnswer,
  stateDescription,
  stateHourlyAnswer,
  stateHubFigures,
  stateLead,
  stateTierAnswer,
} from "@/lib/seo/hub-figures";
import { DC_COUNTED } from "@/lib/seo/statistics";
import { proseState } from "@/lib/utils/format";
import { FOCUS_RING } from "@/lib/utils/styles";
import Link from "next/link";
import { StateDivorceFacts } from "@/components/seo/state-divorce-facts";
import { getDivorceFacts, hasPublishedDivorceFact } from "@/lib/services/divorce-court-facts-service";
import { GuideAndCompareLine } from "@/components/seo/guide-and-compare-line";

interface PageProps {
  params: Promise<{ state: string }>;
}

export async function generateStaticParams() {
  return STATES.map((state) => ({ state: state.slug }));
}

export const revalidate = 604800; // 7 days
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { state: stateSlug } = await params;
  const stateInfo = STATE_BY_SLUG.get(stateSlug);
  if (!stateInfo) return { title: "Not Found", robots: { index: false, follow: false } };

  const chart = stateChart(stateInfo);
  return buildMeta({
    title: `Legal Costs in ${stateInfo.name}`,
    description: stateDescription(stateInfo.name, stateHubFigures(stateInfo.code)),
    path: `/${stateInfo.slug}`,
    image: chart ? chartImage(chart) : undefined,
  });
}

export default async function StateHubPage({ params }: PageProps) {
  const { state: stateSlug } = await params;
  const stateInfo = STATE_BY_SLUG.get(stateSlug);
  if (!stateInfo) notFound();

  // T09: hub lists ONLY pages that exist and pass hasUniqueData — draws from
  // the same INDEXABLE_PAGES set that gates the sitemap and generateMetadata
  // robots directive, so this hub never links to a noindexed page.
  const rows = stateHubFigures(stateInfo.code);
  const where = proseState(stateInfo.name);
  const lead = stateLead(stateInfo.name, rows);
  const hourly = stateHourlyAnswer(stateInfo.name, rows);
  const missing = missingMattersNote(stateInfo.code, stateInfo.name);
  const dateRecord = latestFamily(stateHubDateKeys());
  const chart = stateChart(stateInfo);

  return (
    <div>
      <ArticleSchema
        headline={`Legal Costs in ${where}`}
        description={lead}
        url={`${CANONICAL_ORIGIN}/${stateInfo.slug}`}
        dateModified={dateRecord?.date ?? null}
        image={chart ? `${CANONICAL_ORIGIN}${chartPath(chart)}` : undefined}
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", href: "/" },
          { name: stateInfo.name, href: `/${stateInfo.slug}` },
        ]}
      />

      <section className="bg-gradient-to-b from-teal-50 to-white py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <DisclaimerNote />

          <Breadcrumbs
            className="mt-8 mb-4"
            items={[
              { name: "Home", href: "/" },
              { name: stateInfo.name, href: `/${stateInfo.slug}` },
            ]}
          />

          <UpdatedBadge record={dateRecord} style="day" />
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Legal Costs in {where}
          </h1>
          <p className="mt-3 max-w-3xl text-lg text-slate-600">{lead}</p>
          <AuthorByline lastUpdated={dateRecord?.date ?? null} basis={dateRecord?.basis} className="mt-6" />
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-xl font-semibold text-slate-900">How much does a lawyer cost in {where}?</h2>
          <p className="mt-2 mb-4 text-slate-700">{stateTierAnswer(stateInfo.name, rows)}</p>
          <HubLinks
            rows={rows.map((row) => hubLinkRow(row, `${row.matter} Cost`))}
            labelHeader="Legal Matter"
            caption={`Estimated legal costs in ${where} by matter type and complexity`}
          />
          {rows.some((row) => isCaseExpense(row.categorySlug)) && (
            <p className="mt-3 text-xs text-slate-600">* {CASE_EXPENSE_NOTE}</p>
          )}
          {missing && <p className="mt-3 text-xs text-slate-600">{missing}</p>}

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
          {hourly && (
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                How much do lawyers charge per hour in {where}?
              </h2>
              <p className="mt-2 text-slate-700">{hourly}</p>
            </div>
          )}
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Are legal costs in {where} higher than in other states?
            </h2>
            <p className="mt-2 text-slate-700">{stateComparisonAnswer(stateInfo.name, rows)}</p>
            {chart && <ChartFigure chart={chart} className="mt-6" />}
            <div className="mt-6">
              <HubComparisonTable stateName={stateInfo.name} rows={rows} />
            </div>
            <p className="mt-3 text-xs text-slate-600">
              Median estimates at moderate complexity. The midpoint is the median of the state medians for that
              matter type. Rank 1 is the highest. {DC_COUNTED}
            </p>
          </div>
        </div>
      </section>

      {hasPublishedDivorceFact(stateInfo.code) && (
        <StateDivorceFacts stateName={stateInfo.name} facts={getDivorceFacts(stateInfo.code)} />
      )}

      <HubSources groups={hubSources(rows)} scope={where} />

      <section className="py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Disclaimer id="disclaimer" />
        </div>
      </section>
    </div>
  );
}
