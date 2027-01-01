import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { ArticleSchema } from "@/components/seo/article-schema";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { CostDrivers } from "@/components/seo/category-editorial";
import { Chapter7LawyerFees } from "@/components/seo/chapter-7-lawyer-fees";
import { FactGroupSection } from "@/components/seo/fact-group-section";
import { HubNextStep } from "@/components/seo/guide-and-compare-line";
import { HubLinks } from "@/components/seo/hub-links";
import { categoryRows } from "@/components/seo/hub-rows";
import { PopularPages } from "@/components/seo/popular-pages";
import { RateCredit } from "@/components/seo/rate-credit";
import { StateJump } from "@/components/seo/state-jump";
import { AuthorByline } from "@/components/shared/author-byline";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { PageHeader } from "@/components/shared/page-header";
import { PageMeta } from "@/components/shared/page-meta";
import { Section } from "@/components/shared/section";
import { CATEGORIES, CATEGORY_MAP, hubTitle } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { categoryHubDateKeys, latestFamily } from "@/lib/content-dates";
import { isIndexable } from "@/lib/index-policy";
import { DIVORCE_COURT_FACTS } from "@/lib/next-steps";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { categoryDescription } from "@/lib/seo/hub-figures";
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

  return buildMeta({
    title: hubTitle(categoryInfo.slug, categoryInfo.displayName),
    description: categoryDescription(categoryInfo.slug),
    path: `/category/${categoryInfo.slug}`,
  });
}

export default async function CategoryHubPage({ params }: PageProps) {
  const { category: categorySlug } = await params;
  const categoryInfo = CATEGORY_MAP.get(categorySlug);
  if (!categoryInfo) notFound();

  const { slug, displayName } = categoryInfo;
  const rows = categoryRows(slug);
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
        headline={hubTitle(slug, displayName)}
        description={categoryDescription(slug)}
        url={`${CANONICAL_ORIGIN}/category/${slug}`}
        dateModified={dateRecord?.date ?? null}
      />
      <BreadcrumbSchema items={crumbs} />

      <DisclaimerNote />

      <div className={`${PAGE_WIDTH} pb-16`}>
        <PageHeader
          breadcrumbs={crumbs}
          title={hubTitle(slug, displayName)}
          lead={
            slug === "personal-injury" ? (
              "A personal injury lawyer takes a share of the settlement instead of billing hours."
            ) : (
              <>
                This page shows official figures from courts and government. The lawyer&apos;s hours, and other bills such as
                experts or insurance, come on top. Across the country lawyers charge {formatCurrency(NATIONAL_LAWYER_RATE)} an hour on average (<RateCredit />), an
                average over all kinds of legal work; each state has its own.
              </>
            )
          }
        />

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

        {rows.length > 0 && <StateJump className="mt-6" />}

        {matterFactGroups("US", "", slug).map((group) => (
          <Fragment key={group.id}>
            <FactGroupSection group={group} />
            {slug === "bankruptcy" && group.id === "court-fees" && <Chapter7LawyerFees />}
          </Fragment>
        ))}

        {rows.length > 0 && (
          <Section id="by-state" heading="Official figures in each state">
            <p className="max-w-read text-base text-slate-700">
              All {STATES.length - 1} states and the District of Columbia are listed.
            </p>
            <div className="mt-3 max-w-4xl">
              <HubLinks caption={`${displayName} figures by state`} rows={rows} />
            </div>
          </Section>
        )}

        {rows.length === 0 && linkedStates.length > 0 && (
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

        <CostDrivers categoryInfo={categoryInfo} />

        <p className="mt-8 max-w-note text-sm text-slate-600">
          How these figures were read: court and government figures come from the page linked beside each one, on the day shown.{" "}
          <Link href="/about" className={TEXT_LINK}>
            About this site
          </Link>
        </p>
        <PageMeta updated={dateRecord} style="day" byline={<AuthorByline lastUpdated={null} />} className="mt-3" />

        {/* With no table, the state list above already links the same pages. */}
        {rows.length > 0 && (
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
