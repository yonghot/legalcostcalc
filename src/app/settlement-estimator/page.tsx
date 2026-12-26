import type { Metadata } from "next";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { NextSteps } from "@/components/calculator/next-steps";
import { SettlementEstimatorForm } from "@/components/calculator/settlement-estimator-form";
import { AffiliateCTA } from "@/components/shared/affiliate-cta";
import { getActivePartners } from "@/lib/constants/affiliates";
import { isSafeUrl } from "@/lib/utils/sanitize";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { PageHeader } from "@/components/shared/page-header";
import { PageMeta } from "@/components/shared/page-meta";
import { Section } from "@/components/shared/section";
import { PAGE_WIDTH } from "@/lib/utils/styles";
import { SoftwareApplicationSchema } from "@/components/seo/software-application-schema";
import { getFamilyDate } from "@/lib/content-dates";
import type { NextStep } from "@/lib/next-steps";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";

const DESCRIPTION =
  "Estimate your net settlement after attorney contingency fees and case costs. " +
  "Illustrative only: your signed attorney agreement sets the actual amounts.";
const DATE_RECORD = getFamilyDate("page:settlement-estimator");

const NEXT: NextStep[] = [
  {
    id: "guide",
    href: "/how-legal-fees-work#contingency-fees",
    title: "How a contingency fee is worked out",
    hint: "What the percentage is taken from, and what the agreement has to state.",
  },
  {
    id: "category_hub",
    href: "/category/personal-injury",
    title: "What case expenses run in each state",
    hint: "Our estimates for three kinds of case. The attorney's fee is not in them.",
  },
];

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
          title="How Much of a Settlement Is Left After Fees and Costs?"
          lead="Estimate how much of a personal-injury settlement may be left after the attorney's contingency fee, case costs, and any medical bills or liens you enter."
        />

        <div className="mt-6">
          <SettlementEstimatorForm>
            <Section id="how-it-works" heading="How the estimate works">
              <p className="max-w-read text-base text-slate-700">The calculator applies a simple formula:</p>
              <p className="mt-3 max-w-read text-base font-semibold tabular-nums text-slate-900">
                Amount left for the client = gross settlement &minus; contingency fee &minus; case costs &minus; medical
                bills or liens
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
                <li>
                  <span className="font-semibold text-slate-900">Medical bills or liens</span> — amounts repaid out of
                  the settlement. They are subtracted only if you enter them; we do not estimate them.
                </li>
              </ul>
            </Section>
          </SettlementEstimatorForm>
        </div>

        <NextSteps steps={NEXT} placement="settlement" className="mt-10" />

        <PageMeta updated={DATE_RECORD} style="day" className="mt-8" />

        {/* Affiliate CTA (env-gated) */}
        {getActivePartners("personal-injury", isSafeUrl).length > 0 && (
          <div className="mt-10">
            <AffiliateCTA categorySlug="personal-injury" />
          </div>
        )}
      </div>
    </div>
  );
}
