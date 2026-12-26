import { memo } from "react";
import { ResultDisclaimer } from "@/components/compliance/ResultDisclaimer";
import { ResultMonetization } from "@/components/monetization/ResultMonetization";
import { NextSteps } from "@/components/calculator/next-steps";
import { RelatedMatters } from "@/components/seo/related-matters";
import { EmailMyResults } from "@/components/shared/email-my-results";
import { ResultShare } from "@/components/shared/result-share";
import type { FeaturedPartner } from "@/lib/monetization";
import { proseState } from "@/lib/utils/format";

interface CostResultProps {
  stateName: string;
  categoryName: string;
  /** Category slug for monetization partner filtering. */
  categorySlug?: string;
  /** State code + slug: the RelatedMatters module needs both. */
  stateCode?: string;
  stateSlug?: string;
  /** True on embed/iframe surfaces: suppresses the ResultMonetization stack entirely. */
  monetizationDisabled?: boolean;
  featuredPartners?: FeaturedPartner[];
}

/** What follows a calculation. The order is fixed (docs/ad-exclusion-zones.md): the ad stays last. */
export const CostResult = memo(function CostResult({
  stateName,
  categoryName,
  categorySlug,
  stateCode,
  stateSlug,
  monetizationDisabled,
  featuredPartners,
}: CostResultProps) {
  return (
    <div className="mt-8 space-y-4">
      {categorySlug && <ResultShare calcType={categorySlug} />}

      <ResultDisclaimer />

      <NextSteps
        categorySlug={categorySlug}
        categoryName={categoryName}
        state={stateCode ? { code: stateCode, name: stateName } : undefined}
      />

      {stateCode && stateSlug && categorySlug && (
        <RelatedMatters stateSlug={stateSlug} stateName={stateName} categorySlug={categorySlug} />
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
  );
});
