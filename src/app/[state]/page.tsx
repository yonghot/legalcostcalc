import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { HubLinks, type HubLinkRow } from "@/components/seo/hub-links";
import { STATES, STATE_BY_SLUG } from "@/lib/constants/states";
import { INDEXABLE_PAGES, getModerateMedianCost } from "@/lib/page-index";
import { buildMeta } from "@/lib/seo";
import { FOCUS_RING } from "@/lib/utils/styles";
import { lowerKeepAcronyms } from "@/lib/utils/format";
import Link from "next/link";
import { StateDivorceFacts } from "@/components/seo/state-divorce-facts";
import { getDivorceFacts, hasPublishedDivorceFact } from "@/lib/services/divorce-court-facts-service";
import { GuideAndCompareLine } from "@/components/seo/guide-and-compare-line";

interface PageProps {
  params: Promise<{ state: string }>;
}

export async function generateStaticParams() {
  return STATES.map((state) => ({ state: state.slug }));
}

const matterTypes = (n: number) => `${n} matter type${n === 1 ? "" : "s"}`;

const hubPagesFor = (stateCode: string) =>
  INDEXABLE_PAGES.filter((p) => p.state.code === stateCode).sort((a, b) => a.category.sortOrder - b.category.sortOrder);

export const revalidate = 604800; // 7 days
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { state: stateSlug } = await params;
  const stateInfo = STATE_BY_SLUG.get(stateSlug);
  if (!stateInfo) return { title: "Not Found", robots: { index: false, follow: false } };

  const listed = hubPagesFor(stateInfo.code);
  const named = listed.slice(0, 3).map((p) => lowerKeepAcronyms(p.category.displayName));
  return buildMeta({
    title: `Legal Costs in ${stateInfo.name}`,
    description: `Compare legal costs across ${matterTypes(listed.length)} in ${stateInfo.name}${named.length > 0 ? `, including ${named.join(", ")}` : ""}. Free cost estimates, sourced and dated.`,
    path: `/${stateInfo.slug}`,
  });
}

export default async function StateHubPage({ params }: PageProps) {
  const { state: stateSlug } = await params;
  const stateInfo = STATE_BY_SLUG.get(stateSlug);
  if (!stateInfo) notFound();

  // T09: hub lists ONLY pages that exist and pass hasUniqueData — draws from
  // the same INDEXABLE_PAGES set that gates the sitemap and generateMetadata
  // robots directive, so this hub never links to a noindexed page.
  const rows: HubLinkRow[] = hubPagesFor(stateInfo.code)
    .map((p) => ({
      key: p.category.slug,
      label: `${p.category.displayName} Cost`,
      href: p.path,
      medianCost: getModerateMedianCost(stateInfo.code, p.category.slug),
    }));

  return (
    <div>
      <BreadcrumbSchema
        items={[
          { name: "Home", href: "/" },
          { name: stateInfo.name, href: `/${stateInfo.slug}` },
        ]}
      />

      <section className="bg-gradient-to-b from-teal-50 to-white py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <DisclaimerNote />

          <Breadcrumbs
            className="mt-8 mb-4"
            items={[
              { name: "Home", href: "/" },
              { name: stateInfo.name, href: `/${stateInfo.slug}` },
            ]}
          />

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Legal Costs in {stateInfo.name}
          </h1>
          <p className="mt-3 text-lg text-slate-600">
            Compare estimated legal costs for {matterTypes(rows.length)} in {stateInfo.name}: the median estimate for each.
          </p>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          {rows.length > 0 ? (
            <HubLinks rows={rows} labelHeader="Legal Matter" />
          ) : (
            <p className="text-sm text-slate-500">
              Cost data for {stateInfo.name} is currently being collected.
            </p>
          )}

          <GuideAndCompareLine className="mt-6" />

          <div className="mt-8">
            <Link
              href="/"
              className={`py-3 text-sm font-medium text-teal-700 hover:text-teal-800 ${FOCUS_RING} rounded-sm`}
            >
              ← Calculate your own estimate
            </Link>
          </div>
        </div>
      </section>

      {hasPublishedDivorceFact(stateInfo.code) && (
        <StateDivorceFacts stateName={stateInfo.name} facts={getDivorceFacts(stateInfo.code)} />
      )}

      <section className="py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Disclaimer id="disclaimer" />
        </div>
      </section>
    </div>
  );
}
