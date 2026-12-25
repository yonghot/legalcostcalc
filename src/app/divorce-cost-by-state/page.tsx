import { Metadata } from "next";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { AuthorByline } from "@/components/shared/author-byline";
import { PageHeader } from "@/components/shared/page-header";
import { Section } from "@/components/shared/section";
import { FILING_FEE_SCOPE } from "@/components/seo/divorce-fact-cell";
import { DivorceHubTable, type DivorceHubRow } from "@/components/seo/divorce-hub-table";
import { DivorceHubFaqLink } from "@/components/seo/divorce-hub-faq-link";
import { PAGE_INDEX, getCostByComplexity } from "@/lib/page-index";
import { isIndexable } from "@/lib/index-policy";
import { ArticleSchema } from "@/components/seo/article-schema";
import { ChartFigure } from "@/components/seo/chart-figure";
import { HubNextStep } from "@/components/seo/guide-and-compare-line";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { chartImage, chartPath, divorceTermsChart } from "@/lib/seo/charts";
import { getFamilyDate } from "@/lib/content-dates";
import { divorceFactCounts, getDivorceFacts } from "@/lib/services/divorce-court-facts-service";
import { PAGE_WIDTH } from "@/lib/utils/styles";

export const revalidate = 604800; // 7 days

const DATE_RECORD = getFamilyDate("page:divorce-cost-by-state");
const COUNTS = divorceFactCounts();
const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: "Divorce Cost by State", href: "/divorce-cost-by-state" },
];
const DESCRIPTION = `Estimated divorce costs for 50 states and DC, uncontested vs. contested, plus filing fee amounts for ${COUNTS.filingFeeStated} and residency rules for ${COUNTS.residency} from official pages.`;

export async function generateMetadata(): Promise<Metadata> {
  return buildMeta({
    // Tool-intent, keyword-first title (K07 — never a pure "what is"
    // informational title): the page IS the comparison tool.
    title: "Divorce Cost by State Calculator",
    description: DESCRIPTION,
    path: "/divorce-cost-by-state",
    image: chartImage(divorceTermsChart()),
  });
}

const pickFacts = (code: string) => {
  const { filingFee, residency } = getDivorceFacts(code);
  return { filingFee, residency };
};

export default function DivorceCostByStatePage() {
  // K07 — real per-state simple/complex figures from the seed dataset,
  // framed as uncontested (simple) vs. contested (complex) divorce cost —
  // the actual complexity semantics already used sitewide (T09
  // hasUniqueData gate, CostResult's complexity selector). No interpolation,
  // no invented numbers: every cell is a real costs.json row or a dash.
  const rows: DivorceHubRow[] = PAGE_INDEX.filter((p) => p.category.slug === "divorce")
    .sort((a, b) => a.state.name.localeCompare(b.state.name))
    .map((p) => ({
      key: p.state.code,
      stateName: p.state.name,
      href: isIndexable(p.state.code, "divorce") ? p.path : `/${p.state.slug}`,
      uncontested: getCostByComplexity(p.state.code, "divorce", "simple"),
      contested: getCostByComplexity(p.state.code, "divorce", "complex"),
      ...pickFacts(p.state.code),
    }));
  const chart = divorceTermsChart();

  return (
    <div className="pb-16">
      <ArticleSchema
        headline="Divorce Cost by State: Uncontested vs. Contested"
        description={DESCRIPTION}
        url={`${CANONICAL_ORIGIN}/divorce-cost-by-state`}
        dateModified={DATE_RECORD?.date ?? null}
        image={`${CANONICAL_ORIGIN}${chartPath(chart)}`}
      />
      <BreadcrumbSchema items={BREADCRUMBS} />

      <DisclaimerNote />
      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title="Divorce Cost by State: Uncontested vs. Contested (2026)"
          lead={
            <>
              Compare estimated divorce costs across all 50 states and the District of Columbia. Figures below show the
              median estimated total cost for an <strong className="font-semibold text-slate-900">uncontested</strong>{" "}
              divorce (both spouses agree on terms) versus a{" "}
              <strong className="font-semibold text-slate-900">contested</strong>{" "}
              divorce (disputed terms).
            </>
          }
          updated={DATE_RECORD}
          style="day"
          byline={<AuthorByline lastUpdated={null} />}
        />

        <Section heading="Divorce Cost by State">
          <ChartFigure chart={chart} className="mb-6 max-w-4xl" />
          <p className="mb-4 max-w-note text-sm text-slate-600">
            Each row also shows the state&apos;s court filing fee and residency requirement where an official page stating
            them was found, with a link and the date it was read.
          </p>
          <DivorceHubTable rows={rows} />
          <p className="mt-4 max-w-note text-sm text-slate-600">
            Figures shown are median estimated total costs for each complexity tier. Each is one modeled figure, with no split
            between lawyer and court costs. See an individual state page for the
            full range, hourly rate, assumed duration, and cited sources.
          </p>
        </Section>

        <Section heading="How these estimates are built">
          <div className="max-w-read space-y-4 text-base text-slate-700">
            <p>
              Each state&apos;s cost estimates above are modeled from published national fee guides and rate surveys, not
              quotes from firms in that state. For divorce, the sources cited on every state page are the Nolo and
              LegalZoom guides to what a divorce costs, Clio&apos;s lawyer-rate comparison and the U.S. Bureau of Labor
              Statistics page on lawyers (see the &ldquo;Sources&rdquo; list on each state page). The{" "}
              <strong className="font-semibold text-slate-900">uncontested</strong>{" "}
              figure reflects the &ldquo;simple&rdquo; complexity tier — spouses in agreement on property division,
              custody, and support. The <strong className="font-semibold text-slate-900">contested</strong>{" "}
              figure reflects the &ldquo;complex&rdquo; tier — disputed terms. This is general cost information only, not
              legal advice — actual costs vary by attorney, court, and the specific facts of a case.
            </p>
            <p>
              The court filing fee and residency requirement columns are not estimates. Each entry gives a short summary
              and the text it comes from, quoted from a state court, government or legislature page, with a link to that
              page and the date it was read. A filing fee marked{" "}
              <strong className="font-semibold text-slate-900">Set locally</strong>{" "}
              has no single statewide amount: its source says the fee depends on the county or the location. An entry
              marked <strong className="font-semibold text-slate-900">Not verified</strong>{" "}
              has no figure. {FILING_FEE_SCOPE} {COUNTS.filingFee} of {rows.length} jurisdictions have a filing fee entry (
              {COUNTS.filingFeeStated} with an amount in the source and {COUNTS.filingFeeSetLocally} set locally) and{" "}
              {COUNTS.residency} of {rows.length} have a residency requirement entry.
            </p>
          </div>
        </Section>

        <Section heading="Frequently Asked Questions">
          <div className="max-w-read space-y-6 text-base text-slate-700">
            <div>
              <h3 className="font-semibold text-slate-900">
                What&apos;s the difference between an uncontested and contested divorce?
              </h3>
              <p className="mt-1">
                An uncontested divorce means both spouses agree on all major terms — property division, custody, and
                support. A contested divorce involves disputes over those terms. The table above shows the median estimate
                for each tier in every state.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Where do the state divorce figures come from?</h3>
              <p className="mt-1">
                The cost estimates are medians modeled from national guides and rate surveys, not a count of each
                state&apos;s local court fees. The court filing fee and residency requirement columns are quoted from each
                state&apos;s court, government or legislature page, with the date it was read; a state marked Not verified
                has no figure in those columns. Open a state page for its range, hourly rate, and sources.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Is there a calculator for a single state?</h3>
              <p className="mt-1">
                Yes — use the <DivorceHubFaqLink />{" "}
                to select a state and case complexity for its estimated range, including hourly rate and assumed duration.
              </p>
            </div>
          </div>
        </Section>

        <div className="mt-16">
          <Disclaimer id="disclaimer" />
        </div>

        <HubNextStep className="mt-16" />
      </div>
    </div>
  );
}
