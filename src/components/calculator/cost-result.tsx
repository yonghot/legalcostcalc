import { memo, type Ref } from "react";
import { AnswerPanel } from "@/components/calculator/answer-panel";
import { ResultDisclaimer } from "@/components/compliance/ResultDisclaimer";
import { LegalCostData } from "@/lib/types";
import { proseState } from "@/lib/utils/format";
import { ResultMonetization } from "@/components/monetization/ResultMonetization";
import type { FeaturedPartner } from "@/lib/monetization";
import { RelatedMatters } from "@/components/seo/related-matters";
import { NextSteps } from "@/components/calculator/next-steps";
import { ResultShare } from "@/components/shared/result-share";
import { EmailMyResults } from "@/components/shared/email-my-results";

interface CostResultProps {
  results: LegalCostData[];
  stateName: string;
  categoryName: string;
  /** Optional category slug for monetization partner filtering. */
  categorySlug?: string;
  /** Optional state code + slug — enables the T06 RelatedMatters module when both are present. */
  stateCode?: string;
  stateSlug?: string;
  /** True on embed/iframe surfaces — suppresses the ResultMonetization stack entirely. */
  monetizationDisabled?: boolean;
  featuredPartners?: FeaturedPartner[];
  /** The row the page already publishes, shown before the first press: nothing follows it. */
  example?: boolean;
  pending?: boolean;
  namePlace?: boolean;
  causesHref?: string;
  timingHref?: string;
  panelRef?: Ref<HTMLDivElement>;
}

/** Two cells of the calculator's grid: the answer beside the form, and what follows a calculation under both. */
export const CostResult = memo(function CostResult({
  results,
  stateName,
  categoryName,
  categorySlug,
  stateCode,
  stateSlug,
  monetizationDisabled,
  featuredPartners,
  example,
  pending,
  namePlace,
  causesHref,
  timingHref,
  panelRef,
}: CostResultProps) {
  // Show the first result (filtered by complexity)
  const cost = results[0];

  if (!cost) return null;

  return (
    <>
      <div className="mt-6 lg:col-start-2 lg:row-start-1 lg:mt-0">
        <div className="lg:sticky lg:top-20">
          <div ref={panelRef} className="scroll-mt-20">
            <AnswerPanel
              cost={cost}
              categoryName={categoryName}
              stateName={stateName}
              example={example}
              pending={pending}
              namePlace={namePlace}
              causesHref={causesHref}
              timingHref={timingHref}
            />
          </div>
        </div>
      </div>

      {/* Order after the answer is fixed (docs/ad-exclusion-zones.md): the ad stays last and never between choices and answer. */}
      {!example && (
        <div className="mt-8 space-y-4 lg:col-span-2">
          {categorySlug && <ResultShare calcType={categorySlug} />}

          <ResultDisclaimer />

          <NextSteps
            categorySlug={categorySlug}
            categoryName={categoryName}
            state={stateCode ? { code: stateCode, name: stateName } : undefined}
          />

          {stateCode && stateSlug && categorySlug && (
            <RelatedMatters
              stateSlug={stateSlug}
              stateName={stateName}
              categorySlug={categorySlug}
            />
          )}

          {categorySlug && <EmailMyResults calcType={categorySlug} />}

          <ResultMonetization
            context={`${categoryName} cost in ${proseState(stateName)}`}
            categorySlug={categorySlug}
            stateName={stateName}
            monetizationDisabled={monetizationDisabled}
            featuredPartners={featuredPartners}
          />
        </div>
      )}
    </>
  );
});
