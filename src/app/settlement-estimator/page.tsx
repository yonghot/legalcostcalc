import type { Metadata } from "next";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { SettlementEstimatorForm } from "@/components/calculator/settlement-estimator-form";
import { AffiliateCTA } from "@/components/shared/affiliate-cta";
import { getActivePartners } from "@/lib/constants/affiliates";
import { isSafeUrl } from "@/lib/utils/sanitize";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { PageHeader } from "@/components/shared/page-header";
import { PageMeta } from "@/components/shared/page-meta";
import { Section } from "@/components/shared/section";
import { PAGE_WIDTH, TEXT_LINK } from "@/lib/utils/styles";
import { SoftwareApplicationSchema } from "@/components/seo/software-application-schema";
import { getFamilyDate } from "@/lib/content-dates";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";

const DESCRIPTION =
  "Estimate your net settlement after attorney contingency fees and case costs. " +
  "Illustrative only: your signed attorney agreement sets the actual amounts.";
const DATE_RECORD = getFamilyDate("page:settlement-estimator");

export const metadata: Metadata = buildMeta({
  title: "Settlement Net Estimator — Net Amount After Fees and Costs",
  description: DESCRIPTION,
  path: "/settlement-estimator",
  skipFit: true,
});

export default function SettlementEstimatorPage() {
  return (
    <div className="pb-16">
      <DisclaimerNote />
      <SoftwareApplicationSchema
        name="Settlement Net Estimator"
        description={DESCRIPTION}
        url={`${CANONICAL_ORIGIN}/settlement-estimator`}
        dateModified={DATE_RECORD?.date ?? null}
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", href: "/" },
          { name: "Settlement Net Estimator", href: "/settlement-estimator" },
        ]}
      />

      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={[
            { name: "Home", href: "/" },
            { name: "Settlement Net Estimator", href: "/settlement-estimator" },
          ]}
          title="Settlement Net Estimator"
          lead="Estimate how much of a personal-injury settlement you may receive after attorney contingency fees and case costs are deducted."
        />

        <div className="mt-6">
          <SettlementEstimatorForm />
        </div>

        <PageMeta updated={DATE_RECORD} style="day" className="mt-8" />

        <Section heading="How the estimate works">
          <p className="max-w-read text-base text-slate-700">The calculator applies a simple formula:</p>
          <p className="mt-3 text-base font-semibold tabular-nums text-slate-900">
            Client net = gross settlement &minus; contingency fee &minus; case costs
          </p>
          <ul className="mt-4 max-w-read space-y-3 text-base text-slate-700">
            <li>
              <span className="font-semibold text-slate-900">Gross settlement</span> — the total amount the
              defendant or insurer agrees to pay.
            </li>
            <li>
              <span className="font-semibold text-slate-900">Contingency fee</span> — a percentage of the gross
              that goes to your attorney (commonly 33–40%; some attorneys agree to about 25% when a
              claim settles without a lawsuit).
            </li>
            <li>
              <span className="font-semibold text-slate-900">Case costs</span> — out-of-pocket expenses advanced
              by your attorney (medical records, experts, filing fees, depositions, etc.) that
              are reimbursed from the settlement.
            </li>
          </ul>
          <p className="mt-4 text-sm text-slate-600">
            Source:{" "}
            <a
              href="https://www.alllaw.com/articles/nolo/personal-injury/lawyers-fees.html"
              target="_blank"
              rel="noopener noreferrer"
              className={TEXT_LINK}
            >
              AllLaw: Lawyers&rsquo; Fees in Your Personal Injury Case
            </a>
            {"; "}
            <a
              href="https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_5_fees/"
              target="_blank"
              rel="noopener noreferrer"
              className={TEXT_LINK}
            >
              ABA Model Rule 1.5 (Fees)
            </a>
          </p>
        </Section>

        {/* Affiliate CTA (env-gated) */}
        {getActivePartners("personal-injury", isSafeUrl).length > 0 && (
          <div className="mt-10">
            <AffiliateCTA categorySlug="personal-injury" />
          </div>
        )}

        {/* Site-level bottom disclaimer */}
        <div className="mt-16">
          <Disclaimer id="disclaimer" />
        </div>
      </div>
    </div>
  );
}
