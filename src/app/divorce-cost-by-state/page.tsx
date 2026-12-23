import { Metadata } from "next";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { AuthorByline } from "@/components/shared/author-byline";
import { UpdatedBadge } from "@/components/shared/updated-badge";
import { FILING_FEE_SCOPE } from "@/components/seo/divorce-fact-cell";
import { DivorceHubTable, type DivorceHubRow } from "@/components/seo/divorce-hub-table";
import { DivorceHubFaqLink } from "@/components/seo/divorce-hub-faq-link";
import { PAGE_INDEX, getCostByComplexity } from "@/lib/page-index";
import { isIndexable } from "@/lib/index-policy";
import { ArticleSchema } from "@/components/seo/article-schema";
import { ChartFigure } from "@/components/seo/chart-figure";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { chartImage, chartPath, divorceTermsChart } from "@/lib/seo/charts";
import { getFamilyDate } from "@/lib/content-dates";
import { divorceFactCounts, getDivorceFacts } from "@/lib/services/divorce-court-facts-service";

export const revalidate = 604800; // 7 days

const DATE_RECORD = getFamilyDate("page:divorce-cost-by-state");
const COUNTS = divorceFactCounts();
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
    <div>
      <ArticleSchema
        headline="Divorce Cost by State: Uncontested vs. Contested"
        description={DESCRIPTION}
        url={`${CANONICAL_ORIGIN}/divorce-cost-by-state`}
        dateModified={DATE_RECORD?.date ?? null}
        image={`${CANONICAL_ORIGIN}${chartPath(chart)}`}
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", href: "/" },
          { name: "Divorce Cost by State", href: "/divorce-cost-by-state" },
        ]}
      />

      <section className="bg-gradient-to-b from-teal-50 to-white py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <DisclaimerNote />

          <Breadcrumbs
            className="mt-8 mb-4"
            items={[
              { name: "Home", href: "/" },
              { name: "Divorce Cost by State", href: "/divorce-cost-by-state" },
            ]}
          />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <UpdatedBadge record={DATE_RECORD} style="day" />
          </div>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Divorce Cost by State: Uncontested vs. Contested (2026)
          </h1>
          <p className="mt-3 max-w-3xl text-lg text-slate-600">
            Compare estimated divorce costs across all 50 states and the District of
            Columbia. Figures below show the median estimated total cost for an{" "}
            <strong className="font-semibold text-slate-800">uncontested</strong> divorce
            (both spouses agree on terms) versus a{" "}
            <strong className="font-semibold text-slate-800">contested</strong>{" "}
            divorce (disputed terms). Each row also shows the state&apos;s court filing fee and
            residency requirement where an official page stating them was found, with a link
            and the date it was read.
          </p>

          <AuthorByline
            lastUpdated={DATE_RECORD?.date ?? null}
            basis={DATE_RECORD?.basis}
            className="mt-6"
          />
        </div>
      </section>

      <section className="py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-xl font-semibold text-slate-900">
            How these estimates are built
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Each state&apos;s cost estimates below are modeled from published national
            fee guides and rate surveys, not quotes from firms in that state. For divorce,
            the sources cited on every state page are the Nolo and LegalZoom guides to what
            a divorce costs, Clio&apos;s lawyer-rate comparison and the U.S. Bureau of Labor
            Statistics page on lawyers (see the &ldquo;Sources&rdquo; list on each state
            page). The{" "}
            <strong className="font-medium text-slate-800">uncontested</strong>{" "}figure
            reflects the &ldquo;simple&rdquo; complexity tier — spouses in agreement on
            property division, custody, and support. The{" "}
            <strong className="font-medium text-slate-800">contested</strong>{" "}figure
            reflects the &ldquo;complex&rdquo; tier — disputed terms. This is general
            cost information only, not legal advice — actual costs vary by attorney,
            court, and the specific facts of a case.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            The court filing fee and residency requirement columns are not estimates. Each
            entry gives a short summary and the text it comes from, quoted from a state court,
            government or legislature page, with a link to that page and the date it was read.
            A filing fee marked{" "}
            <strong className="font-medium text-slate-800">Set locally</strong> has no single
            statewide amount: its source says the fee depends on the county or the location. An
            entry marked{" "}
            <strong className="font-medium text-slate-800">Not verified</strong> has no
            figure. {FILING_FEE_SCOPE} {COUNTS.filingFee} of {rows.length} jurisdictions have a filing fee entry
            ({COUNTS.filingFeeStated} with an amount in the source and{" "}
            {COUNTS.filingFeeSetLocally} set locally) and {COUNTS.residency} of {rows.length} have
            a residency requirement entry.
          </p>
        </div>
      </section>

      <section className="py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-xl font-semibold text-slate-900">
            Divorce Cost by State
          </h2>
          <ChartFigure chart={chart} className="mb-6" />
          <DivorceHubTable rows={rows} />
          <p className="mt-3 text-xs text-slate-600">
            Figures shown are median estimated total costs for each complexity tier. See
            an individual state page for the full range, hourly rate, assumed duration,
            and cited sources.
          </p>
        </div>
      </section>

      <section className="py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-xl font-semibold text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-slate-900">
                What&apos;s the difference between an uncontested and contested divorce?
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                An uncontested divorce means both spouses agree on all major terms —
                property division, custody, and support. A contested divorce involves
                disputes over those terms. The table above shows the median estimate for
                each tier in every state.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">
                Where do the state divorce figures come from?
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                The cost estimates are medians modeled from national guides and rate surveys,
                not a count of each state&apos;s local court fees. The court filing fee and
                residency requirement columns are quoted from each state&apos;s court,
                government or legislature page, with the date it was read; a state marked Not
                verified has no figure in those columns. Open a state page for its range,
                hourly rate, and sources.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">
                Is there a calculator for a single state?
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Yes — use the <DivorceHubFaqLink /> to select a state and case complexity
                for its estimated range, including hourly rate and assumed duration.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Disclaimer id="disclaimer" />
        </div>
      </section>
    </div>
  );
}
