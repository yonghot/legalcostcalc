import { Metadata } from "next";
import { notFound } from "next/navigation";
import { CostCalculator } from "@/components/calculator/cost-calculator";
import { getFeaturedPartners } from "@/lib/featured-partners";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { STATES, STATE_BY_SLUG } from "@/lib/constants/states";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/constants/categories";
import { divorceTiming, durationNote } from "@/lib/constants/divorce-timing";
import { figureBasis } from "@/lib/constants/matter-basis";
import { PAGE_WIDTH } from "@/lib/utils/styles";
import { PageHeader } from "@/components/shared/page-header";
import { PageMeta } from "@/components/shared/page-meta";
import { Section } from "@/components/shared/section";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { caseRows } from "@/lib/case-rows";
import { aOrAn, fillState, lowerKeepAcronyms, proseState, titleCase } from "@/lib/utils/format";
import { getCostForPage } from "@/lib/services/cost-service";
import { AffiliateSection } from "@/components/shared/affiliate-section";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { SoftwareApplicationSchema } from "@/components/seo/software-application-schema";
import { ArticleSchema } from "@/components/seo/article-schema";
import { ChartFigure } from "@/components/seo/chart-figure";
import { CostDetailsSection } from "@/components/seo/cost-details-section";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { RelatedLinks } from "@/components/seo/related-links";
import { AuthorByline } from "@/components/shared/author-byline";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { isIndexable } from "@/lib/index-policy";
import {
  costFamilyKey,
  formatDate,
  familyYear,
  getFamilyDate,
  latestContentYear,
} from "@/lib/content-dates";
import { HubLinksBar } from "@/components/seo/hub-links-bar";
import { StateCostAnalysis } from "@/components/seo/state-cost-analysis";
import { CategoryEditorial } from "@/components/seo/category-editorial";
import { AnswerBlock } from "@/components/seo/answer-block";
import { EmbedPanel } from "@/components/embed/embed-panel";
import { buildAnswerBlock } from "@/lib/seo/geo";
import { buildStateCostContext } from "@/lib/seo/state-context";
import { buildStateFaq } from "@/lib/seo/state-faq";
import { chartImage, chartPath, tierChart } from "@/lib/seo/charts";
import { categoryNouns, fitDescription } from "@/lib/seo/hub-figures";
import { pageFeeLines } from "@/lib/verified-fees";
import { NextSteps } from "@/components/calculator/next-steps";
import { pageNextSteps } from "@/lib/next-steps-server";
import { rankStatesByTraffic } from "@/lib/top-traffic";

interface PageProps {
  params: Promise<{ state: string; slug: string }>;
}

function parseCategoryFromSlug(slug: string): string | null {
  if (slug.endsWith("-cost")) {
    return slug.replace(/-cost$/, "");
  }
  return null;
}

export async function generateStaticParams() {
  const params: { state: string; slug: string }[] = [];
  for (const state of STATES) {
    for (const cat of CATEGORIES) {
      params.push({
        state: state.slug,
        slug: `${cat.slug}-cost`,
      });
    }
  }
  return params;
}

export const revalidate = 604800; // 7 days
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { state: stateSlug, slug } = await params;
  const categorySlug = parseCategoryFromSlug(slug);
  const stateInfo = STATE_BY_SLUG.get(stateSlug);
  const categoryInfo = categorySlug ? CATEGORY_MAP.get(categorySlug) : null;

  if (!stateInfo || !categoryInfo) {
    return { title: "Not Found", robots: { index: false, follow: false } };
  }

  const year = familyYear(costFamilyKey(categoryInfo.slug)) ?? latestContentYear();
  const full = categoryInfo.seoDescriptionTemplate
    .replace("{state}", proseState(stateInfo.name))
    .replace("{year}", String(year));
  const description = fitDescription([full, full.replace(", from simple to complex", "")]);

  // T09 thin-page gate + K8 index policy: pages without a real per-page data
  // point (or outside the keep list) are noindex,follow — never removed.
  const indexable = isIndexable(stateInfo.code, categoryInfo.slug);
  const chart = tierChart(stateInfo, categoryInfo);

  return buildMeta({
    title: `${categoryInfo.displayName} Cost in ${stateInfo.name}`,
    description,
    path: `/${stateInfo.slug}/${categorySlug}-cost`,
    year,
    image: chart ? chartImage(chart) : undefined,
    robots: indexable ? undefined : { index: false, follow: true },
  });
}

export default async function StateCategoryPage({ params }: PageProps) {
  const { state: stateSlug, slug } = await params;
  const categorySlug = parseCategoryFromSlug(slug);
  const stateInfo = STATE_BY_SLUG.get(stateSlug);
  const categoryInfo = categorySlug ? CATEGORY_MAP.get(categorySlug) : null;

  if (!stateInfo || !categoryInfo) {
    notFound();
  }

  let costs: Awaited<ReturnType<typeof getCostForPage>> = [];
  try {
    costs = await getCostForPage(categoryInfo.slug, stateInfo.code);
  } catch {
    costs = [];
  }

  const where = proseState(stateInfo.name);
  const headline = `How Much Does ${aOrAn(categoryInfo.proseLabel)} ${titleCase(categoryInfo.proseLabel)} Cost in ${where}?`;
  const moderateCost = costs.find((c) => c.complexity === "moderate");
  const dateRecord = getFamilyDate(costFamilyKey(categoryInfo.slug));

  // CODE-05 — per-entity FAQ answers. The five programmatic answers used to
  // restate the cost band, hourly band, duration and fee list that the answer
  // block, the tier cards and the cost-details section had already shown, which
  // made them the largest identical blocks shared between two sibling pages.
  // `buildStateFaq` keeps the same searched questions but answers each with
  // information found nowhere else on the page (rank, tier-by-tier standing,
  // implied hours, the fee total as a share of this state's median) and picks
  // each answer's shape from where this state's own figures fall. The
  // "currently being collected" fallbacks stay for pairs with no real row —
  // never a fabricated answer.
  const faqContext = buildStateCostContext(stateInfo.code, categoryInfo.slug);
  const dataDrivenFaq =
    faqContext && moderateCost
      ? buildStateFaq(faqContext, categoryInfo.proseLabel)
      : [];

  const collectingFaq = [
    costs.length === 0 && {
      question: `How much does ${aOrAn(categoryInfo.proseLabel)} ${categoryInfo.proseLabel} cost in ${where}?`,
      answer: `Cost data for ${lowerKeepAcronyms(categoryInfo.displayName)} in ${where} is currently being collected.`,
    },
    !costs.some((c) => c.typicalDuration) && {
      question: `How long does ${aOrAn(categoryInfo.proseLabel)} ${categoryInfo.proseLabel} take in ${where}?`,
      answer: `Duration data for ${lowerKeepAcronyms(categoryInfo.displayName)} in ${where} is currently being collected.`,
    },
  ].filter((entry): entry is { question: string; answer: string } => entry !== false);

  const faqQuestions = [
    ...(dataDrivenFaq.length > 0 ? dataDrivenFaq : collectingFaq),
    // Category-specific unique FAQ questions
    ...(categoryInfo.faqTemplates ?? []).map((t) => ({
      question: fillState(t.questionTemplate, stateInfo.name),
      answer: fillState(t.answerTemplate, stateInfo.name),
    })),
  ];

  // Related links
  const otherCategories = CATEGORIES.filter(
    (c) => c.slug !== categoryInfo.slug && isIndexable(stateInfo.code, c.slug),
  );
  const allOtherStates = rankStatesByTraffic(
    STATES.filter((s) => s.code !== stateInfo.code && isIndexable(s.code, categoryInfo.slug)),
    categoryInfo.slug,
  );

  const answerBlockData = buildAnswerBlock({
    category: categoryInfo,
    state: stateInfo,
    costs,
    dateRecord: dateRecord ?? null,
  });

  const timing = divorceTiming(stateInfo.code, categoryInfo.slug);
  const canonicalUrl = `${CANONICAL_ORIGIN}/${stateInfo.slug}/${categoryInfo.slug}-cost`;
  const chart = tierChart(stateInfo, categoryInfo);

  const nextSteps = pageNextSteps({
    stateSlug: stateInfo.slug,
    stateName: stateInfo.name,
    categorySlug: categoryInfo.slug,
    categoryName: categoryInfo.displayName,
    moderateMedian: moderateCost?.costRange.median,
  });

  return (
    <div>
      <ArticleSchema
        headline={headline}
        description={`Estimated ${categoryNouns(categoryInfo)} in ${where}, with sources.`}
        url={canonicalUrl}
        dateModified={dateRecord?.date ?? null}
        image={chart ? `${CANONICAL_ORIGIN}${chartPath(chart)}` : undefined}
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", href: "/" },
          { name: stateInfo.name, href: `/${stateInfo.slug}` },
          { name: `${categoryInfo.displayName} Cost`, href: `/${stateInfo.slug}/${categoryInfo.slug}-cost` },
        ]}
      />
      <SoftwareApplicationSchema
        name={`${categoryInfo.displayName} Cost Calculator — ${stateInfo.name}`}
        description={`Free calculator estimating ${categoryNouns(categoryInfo)} in ${where}.`}
        url={canonicalUrl}
        dateModified={dateRecord?.date ?? null}
      />

      <DisclaimerNote />

      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={[
            { name: "Home", href: "/" },
            { name: stateInfo.name, href: `/${stateInfo.slug}` },
            { name: categoryInfo.displayName, href: `/${stateInfo.slug}/${categoryInfo.slug}-cost` },
          ]}
          title={headline}
          lead={answerBlockData.answerLead}
        />

        {/* The page's single ad slot is inside the calculator's result (docs/ad-exclusion-zones.md). */}
        <div id="calculator" className="mt-6 scroll-mt-20">
          <CostCalculator
            initialCategory={categoryInfo.slug}
            initialState={stateInfo.code}
            example={moderateCost ?? null}
            featuredPartners={getFeaturedPartners()}
          />
        </div>

        <PageMeta
          updated={dateRecord}
          byline={<AuthorByline lastUpdated={dateRecord?.date ?? null} basis={dateRecord?.basis} />}
          className="mt-8"
        />

        <Section id="case-costs" heading={`What each case costs in ${where}`}>
          {answerBlockData.answerRest && (
            <p className="max-w-read text-base text-slate-700">{answerBlockData.answerRest}</p>
          )}
          {answerBlockData.freshnessLabel && (
            <p className="mt-2 text-sm text-slate-600">{answerBlockData.freshnessLabel}</p>
          )}
          {costs.length > 0 && (
            <FeeSchedule
              showCaption
              caption={`Estimated ${categoryInfo.displayName} ${figureBasis(categoryInfo.slug).heading} by case, median`}
              rows={caseRows(costs)}
              className="mt-6 max-w-read"
            />
          )}
          {answerBlockData.costBasisNote && (
            <p className="mt-3 max-w-note text-sm text-slate-600">{answerBlockData.costBasisNote}</p>
          )}
          {costs.some((cost) => cost.typicalDuration) && (
            <p className="mt-3 max-w-note text-sm text-slate-600">
              {durationNote(stateInfo.code, categoryInfo.slug)}
              {timing && (
                <>
                  {` Read ${formatDate(timing.checkedOn, "day")}: `}
                  <FactSourceLinks sources={timing.sources} />.
                </>
              )}
            </p>
          )}
          {chart && <ChartFigure chart={chart} className="mt-8 max-w-4xl" />}
        </Section>

        <div className="mt-16">
          <AnswerBlock block={answerBlockData} answered compact />
        </div>

        <NextSteps steps={nextSteps} placement="answer" className="mt-16" />

        <div className="mt-16">
          <Disclaimer id="disclaimer" />
        </div>
      </div>

      {/* Common Fees, Hourly Rate & Duration */}
      {moderateCost && moderateCost.commonFees.length > 0 && (
        <CostDetailsSection
          categoryName={categoryInfo.displayName}
          stateName={stateInfo.name}
          stateCode={stateInfo.code}
          categorySlug={categoryInfo.slug}
          commonFees={pageFeeLines(costs)}
          hourlyRate={moderateCost.hourlyRate}
          typicalDuration={moderateCost.typicalDuration}
          costs={costs}
        />
      )}

      {/* Affiliate CTAs */}
      <AffiliateSection className="py-8" categorySlug={categoryInfo.slug} stateName={stateInfo.name} />

      {/* T07 — hub links: exactly the 2nd of 3 automated link types per spoke
          (breadcrumb parent is #1 above; sibling cross-links via RelatedLinks
          below are #3). Points to the real state + category hub index pages. */}
      <HubLinksBar stateSlug={stateInfo.slug} stateName={stateInfo.name} categorySlug={categoryInfo.slug} categoryName={categoryInfo.displayName} />

      {/* Internal Links */}
      <RelatedLinks
        stateInfo={stateInfo}
        categoryInfo={categoryInfo}
        otherCategories={otherCategories}
        allOtherStates={allOtherStates}
      />

      {/* CODE-03 — "Embed this calculator" pointer to /embed. Placed below
          the calculator/result area and existing monetization/link modules
          (same LCP/ad-exclusion-zone rationale as K01 below). */}
      <section className="py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EmbedPanel
            embedPath={`/embed/${stateInfo.slug}/${categoryInfo.slug}-cost`}
            label={`${stateInfo.name} ${categoryInfo.displayName} Cost Calculator`}
          />
        </div>
      </section>

      {/* K01 — entity-level editorial depth (how-it-works + worked example +
          visible FAQ text, GEO-relevant on-page text — no longer mirrored as
          FAQPage schema, see CODE-02 note above). Placed below the
          calculator/result area and every existing monetization/link module
          so LCP and the ad-exclusion zone around the calculator widget are
          unaffected. Reuses the same faqQuestions array as before. */}
      <CategoryEditorial
        categoryInfo={categoryInfo}
        stateInfo={stateInfo}
        costs={costs}
        faqQuestions={faqQuestions}
      />

      {/* CODE-05 (부속W) — per-entity publisher content. Sibling pages here
          measured 85.2% identical by 5-gram overlap at ~830 body words, which
          is what AdSense's "low value content" verdict describes. This section
          adds methodology, a data-derived read of THIS state's position,
          two worked examples from its real simple/complex rows, the
          assumptions that break the estimate, and the row's sources — with
          sentence shapes chosen conditionally from this state's own numbers so
          two siblings differ structurally, not just numerically. Placed after
          the calculator/monetization modules so LCP and the ad-exclusion zone
          are unaffected. */}
      <StateCostAnalysis
        stateCode={stateInfo.code}
        stateName={stateInfo.name}
        categorySlug={categoryInfo.slug}
        matterLabel={categoryInfo.proseLabel}
        moderate={moderateCost}
        simple={costs.find((c) => c.complexity === "simple")}
        complex={costs.find((c) => c.complexity === "complex")}
      />

      {/* T13: the standalone in-content <AdProvider> that previously rendered
          here (after the related-links block) was removed for the same "exactly
          ONE programmatic unit per page" reason as above — ResultMonetization's
          DisplaySlot (inside CostResult, below the result block) is the page's
          single ad slot. */}
    </div>
  );
}
