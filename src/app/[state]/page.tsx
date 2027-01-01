import { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleSchema } from "@/components/seo/article-schema";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { FactGroupSection } from "@/components/seo/fact-group-section";
import { HubNextStep } from "@/components/seo/guide-and-compare-line";
import { HubLinks } from "@/components/seo/hub-links";
import { stateRows } from "@/components/seo/hub-rows";
import { RateCredit } from "@/components/seo/rate-credit";
import { SmallEstateLink } from "@/components/seo/small-estate-link";
import { StateDivorceFacts } from "@/components/seo/state-divorce-facts";
import { AuthorByline } from "@/components/shared/author-byline";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { PageHeader } from "@/components/shared/page-header";
import { PageMeta } from "@/components/shared/page-meta";
import { STATES, STATE_BY_SLUG } from "@/lib/constants/states";
import { latestFamily, stateHubDateKeys } from "@/lib/content-dates";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { stateDescription, stateLeadFigures } from "@/lib/seo/hub-figures";
import { getDivorceFacts, hasPublishedDivorceFact } from "@/lib/services/divorce-court-facts-service";
import { getLawyerRate } from "@/lib/services/lawyer-rate-service";
import { stateFactGroups } from "@/lib/services/official-facts-service";
import { formatCurrency, proseState } from "@/lib/utils/format";
import { PAGE_WIDTH } from "@/lib/utils/styles";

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

  return buildMeta({
    title: `Legal Costs in ${stateInfo.name}`,
    description: stateDescription(stateInfo.code, stateInfo.name),
    path: `/${stateInfo.slug}`,
  });
}

export default async function StateHubPage({ params }: PageProps) {
  const { state: stateSlug } = await params;
  const stateInfo = STATE_BY_SLUG.get(stateSlug);
  if (!stateInfo) notFound();

  const where = proseState(stateInfo.name);
  const rate = getLawyerRate(stateInfo.code);
  const dateRecord = latestFamily(stateHubDateKeys());
  const crumbs = [
    { name: "Home", href: "/" },
    { name: stateInfo.name, href: `/${stateInfo.slug}` },
  ];

  return (
    <div>
      <ArticleSchema
        headline={`Legal Costs in ${where}`}
        description={stateDescription(stateInfo.code, stateInfo.name)}
        url={`${CANONICAL_ORIGIN}/${stateInfo.slug}`}
        dateModified={dateRecord?.date ?? null}
      />
      <BreadcrumbSchema items={crumbs} />

      <DisclaimerNote />

      <div className={`${PAGE_WIDTH} pb-16`}>
        <PageHeader
          breadcrumbs={crumbs}
          title={`Legal Costs in ${where}`}
          lead={
            <>
              {rate && (
                <>
                  Lawyers in {where} charge {formatCurrency(rate)} an hour on average (<RateCredit />), an average over all kinds of
                  legal work.{" "}
                </>
              )}
              {stateLeadFigures(stateInfo.code).join(" ")}
            </>
          }
        />

        <div data-visit-section="matters" className="mt-6 max-w-4xl">
          <HubLinks caption={`Legal matters in ${where}`} rows={stateRows(stateInfo.code, stateInfo.name)} />
        </div>

        <PageMeta updated={dateRecord} style="day" byline={<AuthorByline lastUpdated={null} />} className="mt-8" />

        {hasPublishedDivorceFact(stateInfo.code) && (
          <StateDivorceFacts stateName={stateInfo.name} facts={getDivorceFacts(stateInfo.code)} />
        )}

        {stateFactGroups(stateInfo.code, where).map((group) => (
          <FactGroupSection
            key={group.id}
            group={group}
            after={<SmallEstateLink group={group} stateCode={stateInfo.code} where={where} />}
          />
        ))}

        <HubNextStep className="mt-16" />
      </div>
    </div>
  );
}
