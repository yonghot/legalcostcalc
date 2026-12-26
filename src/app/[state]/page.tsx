import { Metadata } from "next";
import { notFound } from "next/navigation";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { ArticleSchema } from "@/components/seo/article-schema";
import { ChartFigure } from "@/components/seo/chart-figure";
import { HubComparisonTable } from "@/components/seo/hub-comparison-table";
import { HubLinks } from "@/components/seo/hub-links";
import { HubSources } from "@/components/seo/hub-sources";
import { AuthorByline } from "@/components/shared/author-byline";
import { PageHeader } from "@/components/shared/page-header";
import { PageMeta } from "@/components/shared/page-meta";
import { Section } from "@/components/shared/section";
import { casePhrase } from "@/lib/constants/case-words";
import { STATES, STATE_BY_SLUG } from "@/lib/constants/states";
import { latestFamily, stateHubDateKeys } from "@/lib/content-dates";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { chartImage, chartPath, stateChart } from "@/lib/seo/charts";
import {
  CASE_EXPENSE_NOTE,
  hubLinkRow,
  hubSources,
  isCaseExpense,
  unlinkedRowsNote,
  stateComparisonAnswer,
  stateDescription,
  stateHourlyAnswer,
  stateHubFigures,
  stateLead,
  stateTierAnswer,
} from "@/lib/seo/hub-figures";
import { CLOSING_FEE_NOTE, DC_COUNTED } from "@/lib/seo/statistics";
import { NOT_PLEA_OR_TRIAL } from "@/lib/next-steps";
import { proseState } from "@/lib/utils/format";
import { PAGE_WIDTH } from "@/lib/utils/styles";
import { StateDivorceFacts } from "@/components/seo/state-divorce-facts";
import { getDivorceFacts, hasPublishedDivorceFact } from "@/lib/services/divorce-court-facts-service";
import { HubNextStep } from "@/components/seo/guide-and-compare-line";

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

  const rows = stateHubFigures(stateInfo.code);
  const where = proseState(stateInfo.name);
  const lead = stateLead(stateInfo.name, rows);
  const hourly = stateHourlyAnswer(stateInfo.name, rows);
  const unlinked = unlinkedRowsNote(rows);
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

      <DisclaimerNote />

      <div className={`${PAGE_WIDTH} pb-16`}>
        <PageHeader
          breadcrumbs={[
            { name: "Home", href: "/" },
            { name: stateInfo.name, href: `/${stateInfo.slug}` },
          ]}
          title={`Legal Costs in ${where}`}
          lead={lead}
        />

        <div data-visit-section="matters" className="mt-6 max-w-4xl">
          <HubLinks
            rows={rows.map((row) => ({
              ...hubLinkRow(row, `${row.matter} Cost`, casePhrase(row.categorySlug, "moderate")),
              id: row.categorySlug,
              ...(row.categorySlug === "dui" && { below: NOT_PLEA_OR_TRIAL }),
              ...(row.categorySlug === "divorce" &&
                hasPublishedDivorceFact(stateInfo.code) && {
                  below: { href: "#divorce-court-facts", label: `Court filing fee and residency rule in ${where}` },
                }),
            }))}
            labelHeader="Legal Matter"
            caption={`Estimated legal costs in ${where} by matter type and complexity. The amount on each row is the moderate-complexity median.`}
          />
          <div className="mt-3 max-w-note space-y-3 text-sm text-slate-600">
            <p>Simple, Moderate and Complex are our names for three kinds of case. Each row says what its moderate case is.</p>
            {rows.some((row) => isCaseExpense(row.categorySlug)) && <p>{CASE_EXPENSE_NOTE}</p>}
            <p>{CLOSING_FEE_NOTE}</p>
            {unlinked && <p>{unlinked}</p>}
          </div>
        </div>

        <PageMeta
          updated={dateRecord}
          byline={<AuthorByline lastUpdated={null} />}
          className="mt-8"
        />

        <Section id="cost" heading={`How much does a lawyer cost in ${where}?`}>
          <p className="max-w-read text-base text-slate-700">{stateTierAnswer(stateInfo.name, rows)}</p>
        </Section>

        {hourly && (
          <Section id="hourly" heading={`How much do lawyers charge per hour in ${where}?`}>
            <p className="max-w-read text-base text-slate-700">{hourly}</p>
          </Section>
        )}

        <Section id="against-other-states" heading={`Are legal costs in ${where} higher than in other states?`}>
          <p className="max-w-read text-base text-slate-700">{stateComparisonAnswer(stateInfo.name, rows)}</p>
          {chart && <ChartFigure chart={chart} className="mt-8 max-w-4xl" />}
          <div className="mt-8 max-w-4xl">
            <HubComparisonTable stateName={stateInfo.name} rows={rows} />
          </div>
          <p className="mt-3 max-w-note text-sm text-slate-600">
            Median estimates at moderate complexity. The midpoint is the median of the state medians for that
            matter type. Rank 1 is the highest. {DC_COUNTED}
          </p>
        </Section>

        {hasPublishedDivorceFact(stateInfo.code) && (
          <StateDivorceFacts stateName={stateInfo.name} facts={getDivorceFacts(stateInfo.code)} />
        )}

        <HubSources groups={hubSources(rows)} scope={where} />

        <HubNextStep className="mt-16" />
      </div>
    </div>
  );
}
