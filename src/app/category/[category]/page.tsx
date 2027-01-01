import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment, type ReactNode } from "react";
import { ArticleSchema } from "@/components/seo/article-schema";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { CostDrivers } from "@/components/seo/category-editorial";
import { Chapter7LawyerFees } from "@/components/seo/chapter-7-lawyer-fees";
import { FactGroupSection } from "@/components/seo/fact-group-section";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { HubNextStep } from "@/components/seo/guide-and-compare-line";
import { HubAnswer } from "@/components/seo/hub-answer";
import { PayLess } from "@/components/seo/pay-less";
import { PopularPages } from "@/components/seo/popular-pages";
import { PostedPrices } from "@/components/seo/posted-prices";
import { ProbateFees } from "@/components/seo/probate-fees";
import { RateCredit } from "@/components/seo/rate-credit";
import { StateFigures } from "@/components/seo/state-figures";
import { StateJump } from "@/components/seo/state-jump";
import { AuthorByline } from "@/components/shared/author-byline";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { PageHeader } from "@/components/shared/page-header";
import { PageMeta } from "@/components/shared/page-meta";
import { Section } from "@/components/shared/section";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { categoryHubDateKeys, dayText, latestFamily } from "@/lib/content-dates";
import { isIndexable } from "@/lib/index-policy";
import { DIVORCE_COURT_FACTS } from "@/lib/next-steps";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { categoryDescription, hubHeadline, hubMetaTitle, priceRaisedBy } from "@/lib/seo/hub-figures";
import { stateTable } from "@/lib/seo/state-table";
import { NATIONAL_LAWYER_RATE } from "@/lib/services/lawyer-rate-service";
import { matterFactGroups } from "@/lib/services/official-facts-service";
import { topTrafficPages } from "@/lib/top-traffic";
import type { FaqLink } from "@/lib/types/category";
import { formatCurrency } from "@/lib/utils/format";
import { PAGE_WIDTH, STANDALONE_LINK, TEXT_LINK } from "@/lib/utils/styles";

interface PageProps {
  params: Promise<{ category: string }>;
}

const FIRST_LINK: Readonly<Record<string, FaqLink>> = {
  divorce: { href: DIVORCE_COURT_FACTS.href, label: DIVORCE_COURT_FACTS.title },
  bankruptcy: { href: "/chapter-7-income-limits", label: "Chapter 7 income limits by state, with a calculator" },
  "estate-planning": { href: "/small-estate-affidavit", label: "Small estate affidavit by state: limits, waits and official forms" },
  "personal-injury": {
    href: "/settlement-estimator",
    label: "Already have a settlement amount? See what is left after the fee and costs",
  },
};

const LEAD: Readonly<Record<string, string>> = {
  bankruptcy: "You pay the court's fee and, if you hire one, a lawyer's flat fee. The court's fee is the same in every state.",
  divorce:
    "You pay the court's fee and, if you hire one, a lawyer: often a flat fee if you both agree, and usually by the hour if you do not.",
  dui: "You pay the lawyer, often one flat fee, and if you are convicted, a fine and other costs that the state sets.",
  "estate-planning":
    "Many lawyers ask one flat fee for writing a will or a living trust. Probate, the court process after a death, is a separate cost.",
  "personal-injury": "A personal injury lawyer takes a share of the settlement instead of billing hours.",
};

const NOTES_READ = dayText("2027-01-02");

const CDL_RULE = {
  citation: "49 CFR 383.51, Table 1",
  url: "https://www.govinfo.gov/content/pkg/CFR-2025-title49-vol5/pdf/CFR-2025-title49-vol5-sec383-51.pdf",
};

const HOME_CAP = [
  {
    citation: "11 U.S.C. 522(p)",
    url: "https://www.govinfo.gov/content/pkg/USCODE-2023-title11/html/USCODE-2023-title11-chap5-subchapII-sec522.htm",
  },
  {
    citation: "notice of adjusted amounts, February 4, 2025",
    url: "https://www.govinfo.gov/content/pkg/FR-2025-02-04/html/2025-02207.htm",
  },
];

/** What the short lines of the table leave out for all states alike. */
const TABLE_NOTES: Readonly<Record<string, readonly ReactNode[]>> = {
  bankruptcy: [
    "The Chapter 13 fee is what a court accepts without a detailed application; a lawyer can apply for more.",
    "Equity is what a home or car is worth minus what is still owed on it.",
    <>
      Federal law can cap home equity gained in the 1,215 days before filing at $214,000, even where the table shows a higher figure
      or no dollar cap. Equity carried over from an earlier home in the same state, bought before those days, does not count (
      <FactSourceLinks sources={HOME_CAP} />, read {NOTES_READ}).
    </>,
    "Some states let a filer use the federal list instead, and a move in the 730 days before filing can change which state's rules apply. Whether a couple filing together can double a figure differs by state.",
  ],
  "criminal-defense": [
    "These are the general limits for a class of crime. The law for a particular crime, such as DUI, can set a higher or lower one.",
    "In some states the court can lower or waive the fee for a public defender, or order a person who can pay to repay more than the fee shown.",
  ],
  dui: [
    "The figures are for a first DUI on alcohol, with no injury and no child in the car; 0.15+ stands for an alcohol reading of 0.15 or more. Rules for drugs, for a lesser charge and for drivers under 21 can differ.",
    "In many states a judge can suspend jail time, or order probation or community service instead.",
    "In the license column, test means a failed alcohol test, refusal a test not taken, and conviction what follows a conviction.",
    <>
      Commercial license: after a first conviction or a refused test, commercial driving stops for at least 1 year, even if it
      happened in a personal car (<FactSourceLinks sources={[CDL_RULE]} />, read {NOTES_READ}).
    </>,
  ],
  "estate-planning": ["The limits are the latest ones; for an earlier death a lower one can apply."],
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

  return buildMeta({
    ...hubMetaTitle(categoryInfo.slug, categoryInfo.displayName),
    description: categoryDescription(categoryInfo.slug),
    path: `/category/${categoryInfo.slug}`,
  });
}

export default async function CategoryHubPage({ params }: PageProps) {
  const { category: categorySlug } = await params;
  const categoryInfo = CATEGORY_MAP.get(categorySlug);
  if (!categoryInfo) notFound();

  const { slug, displayName } = categoryInfo;
  const headline = hubHeadline(slug, displayName);
  const table = stateTable(slug);
  const dateRecord = latestFamily(categoryHubDateKeys(slug));
  const firstLink = FIRST_LINK[slug];
  const linkedStates = STATES.filter((state) => isIndexable(state.code, slug));
  const crumbs = [
    { name: "Home", href: "/" },
    { name: `${displayName} Cost`, href: `/category/${slug}` },
  ];

  return (
    <div>
      <ArticleSchema
        headline={headline}
        description={categoryDescription(slug)}
        url={`${CANONICAL_ORIGIN}/category/${slug}`}
        dateModified={dateRecord?.date ?? null}
      />
      <BreadcrumbSchema items={crumbs} />

      <DisclaimerNote />

      <div className={`${PAGE_WIDTH} pb-16`}>
        <PageHeader
          breadcrumbs={crumbs}
          title={headline}
          lead={
            LEAD[slug] ?? (
              <>
                This page shows official figures from courts and government. The lawyer&apos;s hours and any other bills
                come on top. Across the country lawyers charge {formatCurrency(NATIONAL_LAWYER_RATE)} an hour on average (<RateCredit />), an
                average over all kinds of legal work; each state has its own.
              </>
            )
          }
        />

        <HubAnswer slug={slug} />

        {slug === "dui" && (
          <p className="mt-3 max-w-read text-base text-slate-900">
            Arrested? A license hearing can have a deadline of only days. Check the notice the officer gave.
          </p>
        )}

        {firstLink && (
          <p className="mt-3">
            <Link href={firstLink.href} className={STANDALONE_LINK}>
              {firstLink.label}
            </Link>
          </p>
        )}

        {table && <StateJump className="mt-6" />}

        <PostedPrices slug={slug} />
        {slug === "estate-planning" && <ProbateFees />}

        {matterFactGroups("US", "", slug).map((group) => (
          <Fragment key={group.id}>
            <FactGroupSection group={group} />
            {slug === "bankruptcy" && group.id === "court-fees" && <Chapter7LawyerFees />}
          </Fragment>
        ))}

        <CostDrivers categoryInfo={categoryInfo} first={priceRaisedBy(slug)} />
        <PayLess slug={slug} />

        {table && (
          <Section id="by-state" heading="Official figures in each state">
            <p className="mb-3 max-w-read text-base text-slate-700">
              All {STATES.length - 1}{" "}
              states and the District of Columbia are listed. Each state&apos;s page gives the conditions, the official source and the
              day it was read.{table.rows.some(({ cells }) => cells.some(Boolean) && !cells.every(Boolean)) && " A dash means no official figure here yet."}
            </p>
            {TABLE_NOTES[slug] && (
              <ul className="mb-4 max-w-read list-disc space-y-1 pl-5 text-base text-slate-700">
                {TABLE_NOTES[slug].map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            )}
            <StateFigures caption={`${displayName} figures by state`} table={table} />
          </Section>
        )}

        {!table && linkedStates.length > 0 && (
          <Section id="state-pages" heading="Courts and offices in a state">
            <ul>
              {linkedStates.map((state) => (
                <li key={state.code}>
                  <Link href={`/${state.slug}/${slug}-cost`} className={STANDALONE_LINK}>
                    {displayName} cost in {state.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <p className="mt-8 max-w-note text-sm text-slate-600">
          How these figures were read: court and government figures come from official pages, linked with the day they were read
          {table ? " here or on the state's page" : " beside each one"}.{" "}
          <Link href="/about" className={TEXT_LINK}>
            About this site
          </Link>
        </p>
        <PageMeta updated={dateRecord} style="day" byline={<AuthorByline lastUpdated={null} />} className="mt-3" />

        {/* With no table, the state list above already links the same pages. */}
        {table && (
          <PopularPages
            className="mt-16"
            heading={`Popular ${displayName} cost pages`}
            intro="The pages of this matter that visitors open most."
            pages={topTrafficPages({ categorySlug: slug, limit: 3 })}
          />
        )}

        <HubNextStep className="mt-16" />
      </div>
    </div>
  );
}
