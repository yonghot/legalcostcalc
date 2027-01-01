import { Metadata } from "next";
import Link from "next/link";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { AuthorByline } from "@/components/shared/author-byline";
import { PageHeader } from "@/components/shared/page-header";
import { Section } from "@/components/shared/section";
import { StatisticsTable } from "@/components/seo/statistics-table";
import { DatasetSchema } from "@/components/seo/dataset-schema";
import { CiteThisPage } from "@/components/seo/cite-this-page";
import { citationFor } from "@/lib/seo/citation";
import { HubNextStep } from "@/components/seo/guide-and-compare-line";
import { buildStatistics } from "@/lib/seo/statistics";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { getFamilyDate } from "@/lib/content-dates";
import { BUTTON_OUTLINE, PAGE_WIDTH, TEXT_LINK } from "@/lib/utils/styles";

export const revalidate = 604800; // 7 days

const PAGE_PATH = "/legal-cost-statistics";
const TITLE = "Court fees and legal limits by state";
const DATE_RECORD = getFamilyDate("page:legal-cost-statistics");
const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: "Legal Cost Statistics", href: PAGE_PATH },
];
const DESCRIPTION =
  "Small claims and small estate limits, injury time limits, transfer taxes and divorce filing fees by state, with sources. CSV and JSON files.";

export async function generateMetadata(): Promise<Metadata> {
  return buildMeta({ title: "Court Fees and Legal Limits by State", description: DESCRIPTION, path: PAGE_PATH });
}

export default function LegalCostStatisticsPage() {
  const tables = buildStatistics();
  const canonicalUrl = `${CANONICAL_ORIGIN}${PAGE_PATH}`;

  return (
    <div className="pb-16">
      <BreadcrumbSchema items={BREADCRUMBS} />
      <DatasetSchema
        name="LegalCostCalc court fees and legal limits by state"
        description={DESCRIPTION}
        url={canonicalUrl}
        dateModified={DATE_RECORD?.date ?? null}
        variableMeasured={tables.map(({ label, what }) => ({ name: label, description: what }))}
        distributionUrls={[
          { url: `${canonicalUrl}/data.json`, encodingFormat: "application/json" },
          { url: `${canonicalUrl}/data.csv`, encodingFormat: "text/csv" },
        ]}
      />

      <DisclaimerNote />
      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title={TITLE}
          lead="Each figure was read from a court, law or agency page and stands with its link and the day it was read. Open one figure to see the states."
          updated={DATE_RECORD}
          style="day"
          byline={<AuthorByline lastUpdated={null} />}
        />

        <div className="mt-8 border-t border-slate-300">
          {tables.map((table, i) => (
            <StatisticsTable key={table.id} table={table} open={i === 0} />
          ))}
        </div>

        <Section id="download" heading="Download the figures">
          <p className="max-w-read text-base text-slate-700">
            One line for each figure of a state, with its source and the day it was read. The{" "}
            <Link href="/terms" className={TEXT_LINK}>
              terms
            </Link>{" "}
            say how the files may be reused.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a href={`${PAGE_PATH}/data.json`} className={BUTTON_OUTLINE}>
              Download as JSON
            </a>{" "}
            <a href={`${PAGE_PATH}/data.csv`} className={BUTTON_OUTLINE}>
              Download these tables (CSV)
            </a>
          </div>
          <CiteThisPage citation={citationFor(TITLE, PAGE_PATH, DATE_RECORD?.date ?? null)} />
        </Section>

        <HubNextStep className="mt-16" />
      </div>
    </div>
  );
}
