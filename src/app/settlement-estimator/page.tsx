import type { Metadata } from "next";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { SettlementEstimatorForm } from "@/components/calculator/settlement-estimator-form";
import { AffiliateCTA } from "@/components/shared/affiliate-cta";
import { getActivePartners } from "@/lib/constants/affiliates";
import { isSafeUrl } from "@/lib/utils/sanitize";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { FOCUS_RING } from "@/lib/utils/styles";
import { SoftwareApplicationSchema } from "@/components/seo/software-application-schema";
import { UpdatedBadge } from "@/components/shared/updated-badge";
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
    <div className="bg-gradient-to-b from-teal-50 to-white py-16 sm:py-20">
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

      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {/* Site-level top disclaimer */}
        <DisclaimerNote />

        {/* Breadcrumb */}
        <Breadcrumbs
          className="mt-6"
          items={[
            { name: "Home", href: "/" },
            { name: "Settlement Net Estimator", href: "/settlement-estimator" },
          ]}
        />

        {/* Page header */}
        <div className="mt-6">
          <UpdatedBadge record={DATE_RECORD} style="day" className="mb-3" />
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Settlement Net Estimator
          </h1>
          <p className="mt-3 text-lg text-slate-600">
            Estimate how much of a personal-injury settlement you may receive after attorney
            contingency fees and case costs are deducted. This is an illustrative tool
            only — your actual net will be determined by your signed attorney agreement.
          </p>
        </div>

        {/* How it works */}
        <div className="mt-8 rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">How the estimate works</h2>
          <p className="mt-2 text-sm text-slate-600">
            The calculator applies a simple formula:
          </p>
          <p className="mt-3 rounded-md bg-slate-50 px-4 py-3 font-mono text-sm text-slate-800">
            Client net = Gross settlement &times; (1 &minus; contingency&thinsp;%) &minus; case costs
          </p>
          <ul className="mt-3 space-y-1 text-sm text-slate-600">
            <li>
              <span className="font-medium">Gross settlement</span> — the total amount the
              defendant or insurer agrees to pay.
            </li>
            <li>
              <span className="font-medium">Contingency fee</span> — a percentage of the gross
              that goes to your attorney (commonly 33–40%; some attorneys agree to about 25% when a
              claim settles without a lawsuit).
            </li>
            <li>
              <span className="font-medium">Case costs</span> — out-of-pocket expenses advanced
              by your attorney (medical records, experts, filing fees, depositions, etc.) that
              are reimbursed from the settlement.
            </li>
          </ul>
          <p className="mt-3 text-xs text-slate-600">
            Source:{" "}
            <a
              href="https://www.alllaw.com/articles/nolo/personal-injury/lawyers-fees.html"
              target="_blank"
              rel="noopener noreferrer"
              className={`underline hover:text-teal-700 ${FOCUS_RING} rounded-sm`}
            >
              AllLaw: Lawyers&rsquo; Fees in Your Personal Injury Case
            </a>
            {"; "}
            <a
              href="https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_5_fees/"
              target="_blank"
              rel="noopener noreferrer"
              className={`underline hover:text-teal-700 ${FOCUS_RING} rounded-sm`}
            >
              ABA Model Rule 1.5 (Fees)
            </a>
          </p>
        </div>

        {/* Interactive estimator */}
        <div className="mt-8">
          <SettlementEstimatorForm />
        </div>

        {/* Affiliate CTA (env-gated) */}
        {getActivePartners("personal-injury", isSafeUrl).length > 0 && (
          <div className="mt-10">
            <AffiliateCTA categorySlug="personal-injury" />
          </div>
        )}

        {/* Site-level bottom disclaimer */}
        <div className="mt-10">
          <Disclaimer id="disclaimer" />
        </div>
      </div>
    </div>
  );
}
