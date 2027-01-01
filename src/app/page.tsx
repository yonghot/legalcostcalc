import type { Metadata } from "next";
import Link from "next/link";
import { CostCalculator } from "@/components/calculator/cost-calculator";
import { NextSteps } from "@/components/calculator/next-steps";
import { ArticleSchema } from "@/components/seo/article-schema";
import { HomeAnswer } from "@/components/seo/home-answer";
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
import { POPULAR_STATE_CODES } from "@/lib/constants/popular";
import { STATES } from "@/lib/constants/states";
import { getFamilyDate } from "@/lib/content-dates";
import { getFeaturedPartners } from "@/lib/featured-partners";
import { homeNextSteps } from "@/lib/next-steps-server";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { costPair } from "@/lib/services/cost-pair-service";
import { topTrafficPages } from "@/lib/top-traffic";
import { BUTTON_TEXT, PAGE_WIDTH, STANDALONE_LINK, TEXT_LINK } from "@/lib/utils/styles";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const TITLE = "How much do legal fees cost?";

const ON_THE_PAGES: Readonly<Record<string, string>> = {
  divorce: "Court filing fee, residency rule and waiting period",
  dui: "Penalties, license suspension and reinstatement fee",
  "personal-injury": "Time limit to sue, court fee and limits on the lawyer's share",
  bankruptcy: "Court fees, Chapter 13 lawyer fees and what a filer can keep",
  "real-estate": "Transfer tax, deed recording fee and the lawyer's part",
  "estate-planning": "Small estate limit, probate fees and death taxes",
  "criminal-defense": "Longest sentences, fines and public defender fees",
  immigration: "Government form fees, immigration courts and offices",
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

export default function HomePage() {
  const isPopular = (code: string) => (POPULAR_STATE_CODES as readonly string[]).includes(code);
  const popularStates = STATES.filter((s) => isPopular(s.code));
  const dateModified = getFamilyDate("page:home")?.date ?? null;

  return (
    <div>
      <meta {...IMPACT_VERIFICATION} />
      <OrganizationSchema />
      <SoftwareApplicationSchema
        name="LegalCostCalc — Legal Cost Calculator"
        description="Free calculator for all 50 US states and DC: hours times the state's average lawyer rate, or a flat fee, plus the court's filing fee where it is one amount."
        url="https://legalcostcalc.co/"
        dateModified={dateModified}
      />
      <ArticleSchema headline={TITLE} description={HOME_DESCRIPTION} url={CANONICAL_ORIGIN} dateModified={dateModified} />

      <DisclaimerNote />

      <div className={PAGE_WIDTH}>
        <PageHeader title={TITLE} lead={<HomeAnswer />} />

        <div className="mt-6">
          <CostCalculator
            askPlace
            initialCategory="divorce"
            initialState="CA"
            pair={costPair("divorce", "CA")}
            featuredPartners={getFeaturedPartners()}
          />
        </div>

        <RecentCalculations />
        <PageMeta updated={getFamilyDate("page:home")} style="day" className="mt-8" />

        <Section id="official-figures" heading="Official fees and limits by state">
          <p className="max-w-read text-base text-slate-700">
            Read from court, statute and agency pages, each with its link and the day it was read. Not every figure has
            been read for every state.{" "}
            <Link href="/legal-cost-statistics" className={TEXT_LINK}>
              Compare the states in the statistics
            </Link>
            .
          </p>
          <FeeSchedule
            caption="Official figures by legal matter"
            rows={CATEGORIES.map((category) => ({
              name: category.displayName,
              href: `/category/${category.slug}`,
              detail: ON_THE_PAGES[category.slug],
            }))}
            className="mt-3 max-w-read"
          />
        </Section>

        <Section id="popular-states" heading="Choose a state">
          <StateLinks states={popularStates} className="" />
          <details>
            <summary className={BUTTON_TEXT}>View all {STATES.length - 1} states and DC</summary>
            <StateLinks states={STATES.filter((s) => !isPopular(s.code))} className="mt-1" />
          </details>
        </Section>

        <div className="mt-16">
          <Disclaimer />
        </div>

        <PopularPages
          className="mt-16"
          heading="Most viewed pages"
          intro="The matter and state pages visitors open most."
          pages={topTrafficPages({ limit: 6 })}
        />
      </div>

      <AffiliateSection className="mt-16" />

      <div className={`${PAGE_WIDTH} pb-16`}>
        <NextSteps steps={homeNextSteps()} placement="home" className="mt-16" />
      </div>
    </div>
  );
}
