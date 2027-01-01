import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CostCalculator } from "@/components/calculator/cost-calculator";
import { NextSteps } from "@/components/calculator/next-steps";
import { SettlementEstimatorForm } from "@/components/calculator/settlement-estimator-form";
import { EmbedPanel } from "@/components/embed/embed-panel";
import { ArticleSchema } from "@/components/seo/article-schema";
import { BankruptcyTiming } from "@/components/seo/bankruptcy-timing";
import { Chapter7Income } from "@/components/seo/chapter-7-income";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { CostDrivers, PageFaq } from "@/components/seo/category-editorial";
import { CountyFeeTable } from "@/components/seo/county-fee-table";
import { FactGroupSection } from "@/components/seo/fact-group-section";
import { HubLinksBar } from "@/components/seo/hub-links-bar";
import { RateCredit } from "@/components/seo/rate-credit";
import { RelatedLinks } from "@/components/seo/related-links";
import { SmallEstateLink } from "@/components/seo/small-estate-link";
import { SoftwareApplicationSchema } from "@/components/seo/software-application-schema";
import { AffiliateSection } from "@/components/shared/affiliate-section";
import { AuthorByline } from "@/components/shared/author-byline";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { PageHeader } from "@/components/shared/page-header";
import { PageMeta } from "@/components/shared/page-meta";
import { Section } from "@/components/shared/section";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/constants/categories";
import { STATES, STATE_BY_SLUG } from "@/lib/constants/states";
import { costFamilyKey, familyYear, getFamilyDate, latestContentYear } from "@/lib/content-dates";
import { getFeaturedPartners } from "@/lib/featured-partners";
import { isIndexable } from "@/lib/index-policy";
import { pageNextSteps } from "@/lib/next-steps-server";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { chapter7LawyerFee, hearingDeadline, leadFigures, ONE_FLAT_FEE, pairDescription, pairTitle } from "@/lib/seo/pair-text";
import { buildPairFaq } from "@/lib/seo/state-faq";
import { costPair } from "@/lib/services/cost-pair-service";
import { getDivorceFacts } from "@/lib/services/divorce-court-facts-service";
import { getFacts, matterFactGroups, payingLessGroup, type FactGroup } from "@/lib/services/official-facts-service";
import { rankStatesByTraffic } from "@/lib/top-traffic";
import { aOrAn, formatCurrency, proseState, titleCase } from "@/lib/utils/format";
import { PAGE_WIDTH, TEXT_LINK } from "@/lib/utils/styles";

interface PageProps {
  params: Promise<{ state: string; slug: string }>;
}

export async function generateStaticParams() {
  return STATES.flatMap((state) => CATEGORIES.map((cat) => ({ state: state.slug, slug: `${cat.slug}-cost` })));
}

export const revalidate = 604800; // 7 days
export const dynamicParams = false;

function findPair({ state, slug }: { state: string; slug: string }) {
  const stateInfo = STATE_BY_SLUG.get(state);
  const categoryInfo = slug.endsWith("-cost") ? CATEGORY_MAP.get(slug.replace(/-cost$/, "")) : undefined;
  return stateInfo && categoryInfo ? { stateInfo, categoryInfo } : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const pair = findPair(await params);
  if (!pair) {
    return { title: "Not Found", robots: { index: false, follow: false } };
  }
  const { stateInfo, categoryInfo } = pair;

  const indexable = isIndexable(stateInfo.code, categoryInfo.slug);

  return buildMeta({
    title: pairTitle(categoryInfo, stateInfo),
    description: pairDescription(categoryInfo, stateInfo),
    path: `/${stateInfo.slug}/${categoryInfo.slug}-cost`,
    year: familyYear(costFamilyKey(categoryInfo.slug)) ?? latestContentYear(),
    skipFit: categoryInfo.slug === "bankruptcy",
    // Pages outside the keep list are noindex,follow, never removed.
    robots: indexable ? undefined : { index: false, follow: true },
  });
}

/** The matter's fact groups; bankruptcy says where the Chapter 13 lawyer's fee is missing and keeps the fee timing after the court fees. */
const INTERLOCK =
  "An ignition interlock is a breath tester wired to the car. The car does not start when the driver's breath shows more alcohol than the device allows.";

const namesInterlock = ({ facts }: FactGroup) =>
  facts.some(({ label, summary, exceptions, upcoming }) => /interlock/i.test([label, summary, ...exceptions, upcoming?.change].join(" ")));

function MatterSections({ groups, categorySlug, stateCode, where }: { groups: FactGroup[]; categorySlug: string; stateCode: string; where: string }) {
  if (categorySlug === "divorce") {
    const fee = getDivorceFacts(stateCode).filingFee;
    const conditions = (
      <>
        {fee.status !== "not-verified" && fee.note && <p className="mt-3 max-w-read text-base text-slate-700">{fee.note}</p>}
        <CountyFeeTable fee={fee} />
      </>
    );
    return groups.map((group) => (
      <FactGroupSection key={group.id} group={group} own after={group.id === "court-fees" ? conditions : undefined} />
    ));
  }
  if (categorySlug === "criminal-defense" && !groups.some((group) => group.id === "public-defender")) {
    return (
      <>
        {groups.map((group) => <FactGroupSection key={group.id} group={group} own />)}
        <p className="mt-8 max-w-read text-base text-slate-700">We have not read what a public defender charges in {where}.</p>
      </>
    );
  }
  if (categorySlug !== "bankruptcy") {
    const explained = groups.find(namesInterlock);
    return groups.map((group) => (
      <FactGroupSection
        key={group.id}
        group={group}
        own
        before={group === explained ? INTERLOCK : undefined}
        after={<SmallEstateLink group={group} stateCode={stateCode} where={where} />}
      />
    ));
  }

  const first = new Set(["court-fees", "chapter-7-lawyer-fee", "lawyer-fee"]);
  const lawyerFee = groups.find((group) => group.id === "lawyer-fee");
  const homeOnly = (group: FactGroup) => group.id === "keep" && group.facts.every((fact) => fact.id === "homestead-exemption");
  return (
    <>
      {groups.filter((group) => group.id === "court-fees" || group.id === "chapter-7-lawyer-fee").map((group) => <FactGroupSection key={group.id} group={group} own />)}
      {lawyerFee ? (
        <FactGroupSection group={lawyerFee} own />
      ) : (
        <Section id="lawyer-fee" heading={`What the court says about a Chapter 13 lawyer's fee in ${where}`}>
          <p className="max-w-read text-base text-slate-700">We have no court figure for this fee in {where} yet.</p>
        </Section>
      )}
      <BankruptcyTiming stateCode={stateCode} />
      <Chapter7Income stateCode={stateCode} where={where} />
      {groups.filter((group) => !first.has(group.id)).map((group) => (
        <FactGroupSection
          key={group.id}
          group={group}
          own
          after={homeOnly(group) && <p className="mt-3 max-w-read text-base text-slate-700">{`We have no figure here for a car or other property in ${where}.`}</p>}
        />
      ))}
    </>
  );
}

export default async function StateCategoryPage({ params }: PageProps) {
  const found = findPair(await params);
  if (!found) {
    notFound();
  }
  const { stateInfo, categoryInfo } = found;

  const where = proseState(stateInfo.name);
  const byHours = categoryInfo.slug !== "personal-injury";
  const subject = categoryInfo.slug === "estate-planning" ? "Estate Planning" : `${aOrAn(categoryInfo.proseLabel)} ${titleCase(categoryInfo.proseLabel)}`;
  const headline = `How Much Does ${subject} Cost in ${where}?`;
  const dateRecord = getFamilyDate(costFamilyKey(categoryInfo.slug));
  const path = `/${stateInfo.slug}/${categoryInfo.slug}-cost`;
  const canonicalUrl = `${CANONICAL_ORIGIN}${path}`;
  const description = pairDescription(categoryInfo, stateInfo);
  const pair = costPair(categoryInfo.slug, stateInfo.code);
  const help = payingLessGroup(stateInfo.code, where, categoryInfo.slug);
  const hearing = categoryInfo.slug === "dui" ? hearingDeadline(stateInfo.code) : null;
  const groups = matterFactGroups(stateInfo.code, where, categoryInfo.slug);

  const otherCategories = CATEGORIES.filter((c) => c.slug !== categoryInfo.slug && isIndexable(stateInfo.code, c.slug));
  const allOtherStates = rankStatesByTraffic(
    STATES.filter((s) => s.code !== stateInfo.code && isIndexable(s.code, categoryInfo.slug)),
    categoryInfo.slug,
  );

  const lead = (
    <>
      {!byHours && "A personal injury lawyer takes a share of the settlement instead of billing hours. "}
      {!byHours && getFacts(stateInfo.code, "fees/contingency-limit").length > 0 && `The official rule on that share in ${where} is below. `}
      {!byHours && `We have no official figure for the usual share in ${where}. It is the percentage written in your fee agreement; enter it below.`}
      {categoryInfo.slug === "divorce" && `${leadFigures(stateInfo.code, categoryInfo.slug).join(" ")} `}
      {byHours && categoryInfo.slug !== "bankruptcy" && pair.rate && (
        <>
          Lawyers in {where} charge {formatCurrency(pair.rate)} an hour on average (<RateCredit />).{" "}
        </>
      )}
      {ONE_FLAT_FEE[categoryInfo.slug] && `${ONE_FLAT_FEE[categoryInfo.slug]} `}
      {categoryInfo.slug !== "divorce" && leadFigures(stateInfo.code, categoryInfo.slug).join(" ")}
      {categoryInfo.slug === "bankruptcy" && chapter7LawyerFee(stateInfo.code).length > 0 && (
        <>
          {" "}
          <a href="#chapter-7-lawyer-fee" className={TEXT_LINK}>
            {`What a court in ${where} says about a Chapter 7 lawyer's fee`}
          </a>
        </>
      )}
      {categoryInfo.slug === "dui" && (
        <>
          {" "}
          Arrested? {hearing ?? "A license hearing can have a deadline of only days."} Check the notice the officer gave
          {groups.some((group) => group.id === "license") && (
            <>
              {" "}
              and{" "}
              <a href="#license" className={TEXT_LINK}>
                the license rules
              </a>
            </>
          )}
          .
        </>
      )}
    </>
  );

  return (
    <div>
      <ArticleSchema headline={headline} description={description} url={canonicalUrl} dateModified={dateRecord?.date ?? null} />
      <BreadcrumbSchema
        items={[
          { name: "Home", href: "/" },
          { name: stateInfo.name, href: `/${stateInfo.slug}` },
          { name: `${categoryInfo.displayName} Cost`, href: path },
        ]}
      />
      <SoftwareApplicationSchema
        name={`${categoryInfo.displayName} Cost Calculator: ${stateInfo.name}`}
        description={
          byHours
            ? `Free calculator: a flat fee, or your hours times the average hourly lawyer rate in ${where}, plus a government filing fee where there is one.`
            : "Free calculator: what is left of a settlement after the lawyer's share and costs."
        }
        url={canonicalUrl}
        dateModified={dateRecord?.date ?? null}
      />

      <DisclaimerNote />

      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={[
            { name: "Home", href: "/" },
            { name: stateInfo.name, href: `/${stateInfo.slug}` },
            { name: categoryInfo.displayName, href: path },
          ]}
          title={headline}
          lead={lead}
        />

        {/* The one ad slot is inside the calculator's result (docs/ad-exclusion-zones.md). */}
        <div id="calculator" className="mt-6 scroll-mt-20">
          {byHours ? (
            <CostCalculator
              initialCategory={categoryInfo.slug}
              initialState={stateInfo.code}
              pair={pair}
              featuredPartners={getFeaturedPartners()}
            />
          ) : (
            <SettlementEstimatorForm limits={getFacts(stateInfo.code, "fees/contingency-limit")} />
          )}
        </div>

        <PageMeta updated={dateRecord} style="day" byline={<AuthorByline lastUpdated={null} />} className="mt-8" />

        <MatterSections
          groups={groups}
          categorySlug={categoryInfo.slug}
          stateCode={stateInfo.code}
          where={where}
        />

        <CostDrivers categoryInfo={categoryInfo} />

        {help && <FactGroupSection group={help} />}

        <p className="mt-8 max-w-note text-sm text-slate-600">
          How these figures were read: court and government figures come from the page linked beside each one, on the day shown.{" "}
          <Link href="/about" className={TEXT_LINK}>
            About this site
          </Link>
        </p>

        <NextSteps
          steps={pageNextSteps({
            stateCode: stateInfo.code,
            stateName: stateInfo.name,
            categorySlug: categoryInfo.slug,
            categoryName: categoryInfo.displayName,
          })}
          placement="answer"
          className="mt-16"
        />

        <div className="mt-16">
          <Disclaimer />
        </div>
      </div>

      <AffiliateSection className="mt-16" categorySlug={categoryInfo.slug} stateName={stateInfo.name} />

      <div className={`${PAGE_WIDTH} pb-16`}>
        <PageFaq questions={buildPairFaq(categoryInfo, stateInfo)} />

        <div id="other-costs" data-visit-section="other-costs" className="scroll-mt-20">
          <RelatedLinks
            stateInfo={stateInfo}
            categoryInfo={categoryInfo}
            otherCategories={otherCategories}
            allOtherStates={allOtherStates}
          />
          <HubLinksBar
            stateSlug={stateInfo.slug}
            stateName={stateInfo.name}
            categorySlug={categoryInfo.slug}
            categoryName={categoryInfo.displayName}
          />
        </div>

        <EmbedPanel embedPath={`/embed${path}`} label={`${stateInfo.name} ${categoryInfo.displayName} Cost Calculator`} />
      </div>
    </div>
  );
}
