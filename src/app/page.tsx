import type { Metadata } from "next";
import Link from "next/link";
import { CostCalculator } from "@/components/calculator/cost-calculator";
import { NextSteps } from "@/components/calculator/next-steps";
import { ArticleSchema } from "@/components/seo/article-schema";
import { ChartFigure } from "@/components/seo/chart-figure";
import { HomeAnswer, HomeMatterSpan } from "@/components/seo/home-answer";
import { HomePublisherContent } from "@/components/seo/home-publisher-content";
import { OrganizationSchema } from "@/components/seo/organization-schema";
import { PopularPages } from "@/components/seo/popular-pages";
import { SoftwareApplicationSchema } from "@/components/seo/software-application-schema";
import { AffiliateSection } from "@/components/shared/affiliate-section";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { PageHeader } from "@/components/shared/page-header";
import { PageMeta } from "@/components/shared/page-meta";
import { RecentCalculations } from "@/components/shared/recent-calculations";
import { Section } from "@/components/shared/section";
import { HOME_DESCRIPTION } from "@/lib/constants/benchmarks";
import { CATEGORIES } from "@/lib/constants/categories";
import { figureBasis } from "@/lib/constants/matter-basis";
import { POPULAR_STATE_CODES } from "@/lib/constants/popular";
import { STATES } from "@/lib/constants/states";
import { getFamilyDate } from "@/lib/content-dates";
import { getFeaturedPartners } from "@/lib/featured-partners";
import { homeNextSteps } from "@/lib/next-steps-server";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { chartPath, matterTypeChart } from "@/lib/seo/charts";
import { buildStatisticsAggregate } from "@/lib/seo/statistics";
import { getCostForPage } from "@/lib/services/cost-service";
import { topTrafficPages } from "@/lib/top-traffic";
import { formatCurrency } from "@/lib/utils/format";
import { BUTTON_TEXT, PAGE_WIDTH, STANDALONE_LINK, TEXT_LINK } from "@/lib/utils/styles";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

// impact.com checks this tag on the home page and reads `value`, which React's meta type lacks.
const IMPACT_VERIFICATION = {
  name: "impact-site-verification",
  value: "527ac271-80d1-4abd-aeba-ad3dd9e65407",
};

const STATE_GRID = "grid grid-cols-2 gap-x-4 sm:grid-cols-3 md:grid-cols-5";

function StateLinks({ states, className }: { states: typeof STATES; className: string }) {
  return (
    <ul className={`${className} ${STATE_GRID}`}>
      {states.map((state) => (
        <li key={state.code}>
          <Link href={`/${state.slug}`} className={STANDALONE_LINK}>
            {state.name}
          </Link>{" "}
        </li>
      ))}
    </ul>
  );
}

export default async function HomePage() {
  const isPopular = (code: string) => (POPULAR_STATE_CODES as readonly string[]).includes(code);
  const popularStates = STATES.filter((s) => isPopular(s.code));
  const popularPages = topTrafficPages({ limit: 6 });
  const chart = matterTypeChart();
  const { categoryRows } = buildStatisticsAggregate();
  const matterRows = CATEGORIES.map((category) => {
    const stat = categoryRows.find((row) => row.categorySlug === category.slug);
    return {
      name: `${category.displayName}${figureBasis(category.slug).tag}`,
      amount: stat ? formatCurrency(stat.nationalAverage) : null,
      href: `/category/${category.slug}`,
      detail: category.description,
    };
  });

  let costs: Awaited<ReturnType<typeof getCostForPage>> = [];
  try {
    costs = await getCostForPage("divorce", "CA");
  } catch {
    costs = [];
  }
  const example = costs.find((cost) => cost.complexity === "moderate") ?? null;

  return (
    <div>
      <meta {...IMPACT_VERIFICATION} />
      <OrganizationSchema />
      <SoftwareApplicationSchema
        name="LegalCostCalc — Legal Cost Calculator"
        description="Free legal cost calculator for all 50 US states. Modeled cost estimates for divorce, DUI, bankruptcy, personal injury, and more."
        url="https://legalcostcalc.co/"
        dateModified={getFamilyDate("page:home")?.date ?? null}
      />
      {/* No FAQPage JSON-LD: the questions below stay as visible text only. */}
      <ArticleSchema
        headline="How Much Do Legal Fees Really Cost?"
        description={HOME_DESCRIPTION}
        url={CANONICAL_ORIGIN}
        dateModified={getFamilyDate("page:home")?.date ?? null}
        image={`${CANONICAL_ORIGIN}${chartPath(chart)}`}
      />

      <DisclaimerNote />

      <div className={PAGE_WIDTH}>
        <PageHeader title="How Much Do Legal Fees Really Cost?" lead={<HomeAnswer />} />

        <div className="mt-6">
          <CostCalculator
            askPlace
            initialCategory="divorce"
            initialState="CA"
            example={example}
            featuredPartners={getFeaturedPartners()}
          />
        </div>

        <RecentCalculations />
        <PageMeta updated={getFamilyDate("page:home")} style="day" className="mt-8" />

        <Section id="matter-costs" heading="What each matter costs">
          <HomeMatterSpan />
          <FeeSchedule
            showCaption
            caption="Average of the state medians for a moderate-complexity case, by legal matter"
            rows={matterRows}
            className="mt-6 max-w-read"
          />
          <ChartFigure chart={chart} dated={false} className="mt-8 max-w-4xl" />
        </Section>

        <div className="mt-16">
          <Disclaimer />
        </div>

        <PopularPages
          className="mt-16"
          heading="Popular legal cost estimates"
          intro={
            <>
              Cost estimates ranked by page views. To see how fees are billed first, read{" "}
              <Link href="/how-legal-fees-work" className={TEXT_LINK}>
                how legal fees work
              </Link>
              , or put two states side by side in the{" "}
              <Link href="/compare" className={TEXT_LINK}>
                compare tool
              </Link>
              .
            </>
          }
          pages={popularPages}
        />

        <Section id="popular-states" heading="Popular States">
          <p className="max-w-read text-base text-slate-700">
            Browse legal costs by state. Each page shows costs for all legal categories.
          </p>
          <StateLinks states={popularStates} className="mt-3" />
          {STATES.length > popularStates.length && (
            <details>
              <summary className={BUTTON_TEXT}>View all {STATES.length - 1} states and DC</summary>
              <StateLinks states={STATES.filter((s) => !isPopular(s.code))} className="mt-1" />
            </details>
          )}
        </Section>
      </div>

      <AffiliateSection className="mt-16" />

      <div className={`${PAGE_WIDTH} pb-16`}>
        <HomePublisherContent />

        <Section id="faq" heading="Frequently Asked Questions">
          <dl className="max-w-read space-y-6">
            <div>
              <dt className="text-base font-semibold text-slate-900">
                How much does hiring a lawyer cost in the United States?
              </dt>
              <dd className="mt-2 text-base text-slate-700">
                Attorney fees vary widely by practice area, state, and case complexity. Hourly
                rates typically range from $150 to $500+, while some cases use flat fees or
                contingency arrangements. Use our free calculator to get cost estimates specific
                to your legal matter and state.
              </dd>
              <dd className="mt-2 text-sm leading-6 text-slate-600">
                Sources:{" "}
                <a
                  href="https://www.clio.com/resources/legal-trends/compare-lawyer-rates/"
                  className={TEXT_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Clio Legal Trends Report
                </a>
                {"; "}
                <a
                  href="https://www.bls.gov/ooh/legal/lawyers.htm"
                  className={TEXT_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Bureau of Labor Statistics — Lawyers
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-base font-semibold text-slate-900">
                What factors affect legal costs?
              </dt>
              <dd className="mt-2 text-base text-slate-700">
                The main factors are: the type of legal matter (divorce, DUI, bankruptcy,
                etc.), your state, case complexity (simple, moderate, or complex), attorney
                experience, and whether the case goes to trial. Court filing fees and expert
                witness costs can also add to the total.
              </dd>
            </div>
            <div>
              <dt className="text-base font-semibold text-slate-900">
                Are the cost estimates on LegalCostCalc accurate?
              </dt>
              <dd className="mt-2 text-base text-slate-700">
                Our estimates are illustrative ranges modeled from published national
                fee guides and rate surveys. They are intended as a
                starting reference; actual costs may vary based on individual circumstances.
                This tool provides general information, not legal advice.
              </dd>
            </div>
            <div>
              <dt className="text-base font-semibold text-slate-900">
                What legal categories does LegalCostCalc cover?
              </dt>
              <dd className="mt-2 text-base text-slate-700">
                We currently cover 8 legal categories across all 50 US states plus DC:
                Divorce, DUI/DWI, Personal Injury, Bankruptcy, Real Estate Closing, Estate
                Planning/Probate, Criminal Defense, and Immigration. Each category includes
                cost ranges, typical duration and common fees, plus hourly rates (or contingency
                percentages for personal injury).
              </dd>
            </div>
          </dl>
        </Section>

        <NextSteps steps={homeNextSteps()} placement="home" className="mt-16" />
      </div>
    </div>
  );
}
