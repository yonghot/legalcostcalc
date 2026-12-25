import { Metadata } from "next";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { AuthorByline } from "@/components/shared/author-byline";
import { PageHeader } from "@/components/shared/page-header";
import { Section } from "@/components/shared/section";
import { StatisticsTable } from "@/components/seo/statistics-table";
import { DatasetSchema } from "@/components/seo/dataset-schema";
import { ChartFigure } from "@/components/seo/chart-figure";
import { HubSources } from "@/components/seo/hub-sources";
import { HubNextStep } from "@/components/seo/guide-and-compare-line";
import { chartImage, chartPath, matterTypeChart } from "@/lib/seo/charts";
import { allHubFigures, hubSources } from "@/lib/seo/hub-figures";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import { figureBasis } from "@/lib/constants/matter-basis";
import { ALL_STATES_AND_DC } from "@/lib/constants/states";
import { CLOSING_FEE_NOTE, DC_COUNTED, buildStatisticsAggregate } from "@/lib/seo/statistics";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { getFamilyDate } from "@/lib/content-dates";
import { aOrAn, formatCurrency, lowerKeepAcronyms } from "@/lib/utils/format";
import { BUTTON_OUTLINE, PAGE_WIDTH } from "@/lib/utils/styles";

export const revalidate = 604800; // 7 days

const PAGE_PATH = "/legal-cost-statistics";
const DATE_RECORD = getFamilyDate("page:legal-cost-statistics");
const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: "Legal Cost Statistics", href: PAGE_PATH },
];

export async function generateMetadata(): Promise<Metadata> {
  const { categoryRows } = buildStatisticsAggregate();
  const top = categoryRows[0]!;
  const bottom = categoryRows[categoryRows.length - 1]!;
  return buildMeta({
    // Tool/data-intent title, not a pure "what is" informational phrasing —
    // the page IS the citable statistics asset.
    title: "Legal Cost Statistics by State",
    description:
      `Average state medians for ${categoryRows.length} legal matter types, from ${formatCurrency(top.nationalAverage)} for ` +
      `${lowerKeepAcronyms(top.categoryDisplayName)} to ${formatCurrency(bottom.nationalAverage)} for ` +
      `${lowerKeepAcronyms(bottom.categoryDisplayName)}, with JSON and CSV downloads.`,
    path: PAGE_PATH,
    image: chartImage(matterTypeChart()),
  });
}

export default function LegalCostStatisticsPage() {
  const aggregate = buildStatisticsAggregate();
  const { headline, categoryRows, rankedRows, findings, totalDataPoints } = aggregate;
  const headlineLabel = CATEGORY_MAP.get(headline.categorySlug)!.proseLabel;
  const canonicalUrl = `${CANONICAL_ORIGIN}${PAGE_PATH}`;
  const chart = matterTypeChart();

  return (
    <div className="pb-16">
      <BreadcrumbSchema items={BREADCRUMBS} />

      {/* CODE-04 — Dataset JSON-LD (schema.org/Dataset is still fully
          supported for SERP/AI indexing in 2026, unlike FAQPage/HowTo —
          see CODE-02). Points at the same real aggregation rendered below
          and the downloadable data.json/data.csv feeds. */}
      <DatasetSchema
        name="LegalCostCalc Legal Cost Statistics"
        description={`Average of state median legal costs, highest- and lowest-cost states, and cross-state comparisons across ${categoryRows.length} legal matter types in the United States. Personal injury figures are case expenses and real estate closing figures are attorney fees.`}
        url={canonicalUrl}
        dateModified={DATE_RECORD?.date ?? null}
        image={`${CANONICAL_ORIGIN}${chartPath(chart)}`}
        variableMeasured={categoryRows.map((row) => ({
          name: `Average state median ${row.categoryDisplayName} ${figureBasis(row.categorySlug).inTitles}`,
          value: row.nationalAverage,
          description: `Mean of the moderate-complexity state medians across ${ALL_STATES_AND_DC}.`,
        }))}
        distributionUrls={[
          { url: `${canonicalUrl}/data.json`, encodingFormat: "application/json" },
          { url: `${canonicalUrl}/data.csv`, encodingFormat: "text/csv" },
        ]}
      />

      <DisclaimerNote />
      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title="Legal Cost Statistics by State"
          lead={
            <>
              <span className="font-semibold tabular-nums text-teal-700">{formatCurrency(headline.nationalAverage)}</span>{" "}
              — the average of state median costs for {aOrAn(headlineLabel)} {headlineLabel}, the highest average of the{" "}
              {rankedRows.length} matter types other than personal injury, whose figures are case expenses only. It covers{" "}
              {ALL_STATES_AND_DC}; the page covers {totalDataPoints} state-level estimates in all.
            </>
          }
          updated={DATE_RECORD}
          style="day"
          byline={<AuthorByline lastUpdated={null} />}
        />

        <Section heading="Key Findings">
          <ul className="max-w-read list-disc space-y-3 pl-5 text-base text-slate-700">
            {findings.map((finding) => (
              <li key={finding}>{finding}</li>
            ))}
          </ul>
        </Section>

        <Section heading="Median Cost by Matter Type">
          <ChartFigure chart={chart} pageRecord={DATE_RECORD} className="mb-6 max-w-4xl" />
          <StatisticsTable rows={categoryRows} />
          <p className="mt-4 max-w-read text-sm text-slate-600">
            Each average is the mean of the moderate-complexity state median estimates for that matter type, taken over{" "}
            {ALL_STATES_AND_DC}. {DC_COUNTED}{" "}
            See each matter type&apos;s individual state pages for the sources behind the estimates. Figures are estimates
            modeled from published national fee guides and rate surveys, not quotes from firms in each state. Where states
            tie for the highest or lowest median, the table names one and counts the others. Personal injury figures are
            estimated case expenses, not attorney fees; the attorney&apos;s fee is a contingency percentage of any
            recovery. {CLOSING_FEE_NOTE}
          </p>
        </Section>

        <Section heading="Download the Data">
          <p className="max-w-read text-base text-slate-700">
            The figures above are available as machine-readable feeds for research, journalism, and data-storytelling use —
            the same numbers shown on this page, with no additional processing.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a href={`${PAGE_PATH}/data.json`} className={BUTTON_OUTLINE}>
              Download as JSON
            </a>{" "}
            <a href={`${PAGE_PATH}/data.csv`} className={BUTTON_OUTLINE}>
              Download as CSV
            </a>
          </div>
        </Section>

        <HubSources groups={hubSources(allHubFigures())} scope="each state" ranges={false} />

        <div className="mt-16">
          <Disclaimer id="disclaimer" />
        </div>

        <HubNextStep className="mt-16" />
      </div>
    </div>
  );
}
