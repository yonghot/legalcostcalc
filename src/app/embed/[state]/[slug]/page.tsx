import { Metadata } from "next";
import { notFound } from "next/navigation";
import { CostCalculator } from "@/components/calculator/cost-calculator";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { EmbedLoadedTracker } from "@/components/embed/embed-loaded-tracker";
import { EmbedResizeReporter } from "@/components/embed/embed-resize-reporter";
import { AnswerBlock } from "@/components/seo/answer-block";
import { buildAnswerBlock } from "@/lib/seo/geo";
import { proseState } from "@/lib/utils/format";
import { STANDALONE_LINK } from "@/lib/utils/styles";
import { getCostForPage } from "@/lib/services/cost-service";
import { costFamilyKey, getFamilyDate } from "@/lib/content-dates";
import { STATES, STATE_BY_SLUG } from "@/lib/constants/states";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/constants/categories";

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
      params.push({ state: state.slug, slug: `${cat.slug}-cost` });
    }
  }
  return params;
}

export const revalidate = 604800; // 7 days
export const dynamicParams = false;

// Never indexed: the canonical content is the full page.
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { state: stateSlug, slug } = await params;
  const categorySlug = parseCategoryFromSlug(slug);
  const stateInfo = STATE_BY_SLUG.get(stateSlug);
  const categoryInfo = categorySlug ? CATEGORY_MAP.get(categorySlug) : null;
  const title =
    stateInfo && categoryInfo
      ? `${categoryInfo.displayName} Cost Calculator — ${stateInfo.name}`
      : "Legal Cost Calculator";

  return {
    title,
    robots: { index: false, follow: false, "max-image-preview": "large" },
  };
}

// No ads inside the frame.
export default async function EmbedCalculatorPage({ params }: PageProps) {
  const { state: stateSlug, slug } = await params;
  const categorySlug = parseCategoryFromSlug(slug);
  const stateInfo = STATE_BY_SLUG.get(stateSlug);
  const categoryInfo = categorySlug ? CATEGORY_MAP.get(categorySlug) : null;

  if (!stateInfo || !categoryInfo) {
    notFound();
  }

  const canonicalUrl = `https://legalcostcalc.co/${stateInfo.slug}/${categoryInfo.slug}-cost`;
  // rel must stay nofollow ugc: a followed widget link is a link-scheme violation.
  const attributionUrl = `${canonicalUrl}?utm_source=embed&utm_medium=widget&utm_campaign=embed`;

  let costs: Awaited<ReturnType<typeof getCostForPage>> = [];
  try {
    costs = await getCostForPage(categoryInfo.slug, stateInfo.code);
  } catch {
    costs = [];
  }
  const answerBlockData = buildAnswerBlock({
    category: categoryInfo,
    state: stateInfo,
    costs,
    dateRecord: getFamilyDate(costFamilyKey(categoryInfo.slug)) ?? null,
  });

  return (
    <div className="bg-white">
      <EmbedLoadedTracker />
      <EmbedResizeReporter />
      <DisclaimerNote />
      {/* The calculator comes first: it has to show inside the snippet's frame height without the resize script. */}
      <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
        <h1 className="text-xl font-bold text-slate-900">
          {categoryInfo.displayName} Cost in {proseState(stateInfo.name)}
        </h1>

        <div className="mt-3">
          <CostCalculator
            initialCategory={categoryInfo.slug}
            initialState={stateInfo.code}
            monetizationDisabled
          />
        </div>

        <div className="mt-16">
          <AnswerBlock block={answerBlockData} />
        </div>

        <div className="mt-16">
          <Disclaimer id="disclaimer" />
        </div>

        <div className="mt-4 text-center">
          <a
            href={attributionUrl}
            target="_blank"
            rel="noopener nofollow ugc"
            className={`${STANDALONE_LINK} text-sm`}
          >
            Powered by LegalCostCalc
          </a>
        </div>
      </div>
    </div>
  );
}
