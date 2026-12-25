import Link from "next/link";
import { aOrAn, formatCurrency, oneDecimal, proseState } from "@/lib/utils/format";
import { formatDate } from "@/lib/content-dates";
import { FILING_FEE_SCOPE } from "@/components/seo/divorce-fact-cell";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { figureBasis } from "@/lib/constants/matter-basis";
import { durationCaveat, legalMinimumDuration } from "@/lib/constants/divorce-timing";
import { verifiedFeeForLine } from "@/lib/verified-fees";
import type { CostRange, LegalCostData } from "@/lib/types";

interface CostDetailsSectionProps {
  categoryName: string;
  stateName: string;
  stateCode?: string;
  categorySlug?: string;
  commonFees: string[];
  hourlyRate?: CostRange;
  typicalDuration?: string;
  /** All complexity rows for this pair — real data only, used for the levers list. */
  costs?: LegalCostData[];
}

export function CostDetailsSection({
  categoryName,
  stateName,
  stateCode,
  categorySlug,
  commonFees,
  hourlyRate,
  typicalDuration,
  costs = [],
}: CostDetailsSectionProps) {
  // CODE-05 — "what affects cost" used to be a hardcoded five-item list,
  // byte-identical on all 408 pages and already covered by the answer block's
  // cost-factor list higher up. It is now the same five levers QUANTIFIED from
  // this state's own rows, so the section carries information instead of
  // repeating a generic checklist.
  const simple = costs.find((c) => c.complexity === "simple");
  const moderate = costs.find((c) => c.complexity === "moderate");
  const complex = costs.find((c) => c.complexity === "complex");
  const impliedHours = (row?: LegalCostData) =>
    row && row.hourlyRate.median > 0 ? Math.round(row.costRange.median / row.hourlyRate.median) : null;

  const checkedFor = (fee: string) =>
    stateCode && categorySlug ? verifiedFeeForLine(fee, stateCode, categorySlug) : null;
  const hasCheckedFee = commonFees.some((fee) => checkedFor(fee));
  const hasGenericFigure = commonFees.some((fee) => /[$%]/.test(fee) && !checkedFor(fee));

  const where = proseState(stateName);
  const caveat = durationCaveat(stateCode ?? "", categorySlug ?? "");
  const nationalScope = "For moderate complexity cases (a national assumption, the same in every state)";
  const durationScope = legalMinimumDuration(stateCode ?? "", categorySlug ?? "")
    ? caveat
    : caveat
      ? `${nationalScope}. ${caveat}`
      : nationalScope;
  const hasHourly = (hourlyRate?.median ?? 0) > 0;
  const contingency = !hasHourly ? (moderate?.contingencyFee ?? null) : null;

  const levers: string[] = [];
  const basis = figureBasis(categorySlug ?? "");
  if (simple && complex && simple.costRange.median > 0) {
    const multiple = oneDecimal(complex.costRange.median / simple.costRange.median);
    levers.push(
      `${basis.isTotal ? "Complexity tier" : `Estimated ${basis.nouns}`}: ${formatCurrency(
        simple.costRange.median,
      )} at the simple tier to ${formatCurrency(complex.costRange.median)} at the complex tier, ${aOrAn(
        String(multiple),
      )} ${multiple}x span.`,
    );
  }
  if (contingency) {
    levers.push(
      `Fee arrangement: contingency, ${contingency.low}%–${contingency.high}% of any recovery at moderate complexity (a typical nationwide range, not specific to ${where}).`,
    );
  }
  if (simple && complex && moderate && [simple, moderate, complex].every((row) => row.hourlyRate.median > 0)) {
    levers.push(
      `Attorney rate: ${formatCurrency(simple.hourlyRate.low)}–${formatCurrency(
        complex.hourlyRate.high,
      )} an hour across the three tiers, median ${formatCurrency(
        moderate.hourlyRate.median,
      )} at moderate complexity.`,
    );
  }
  const hoursSimple = impliedHours(simple);
  const hoursModerate = impliedHours(moderate);
  const hoursComplex = impliedHours(complex);
  if (hoursSimple && hoursModerate && hoursComplex) {
    levers.push(
      `Billed hours: about ${hoursSimple} implied at the simple tier, ${hoursModerate} at moderate and ${hoursComplex} at the complex tier.`,
    );
  }

  return (
    <section className="border-t border-slate-100 bg-slate-50 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Fee arrangement (hourly or contingency) + duration summary */}
        {(hasHourly || contingency) && (
          <div className="mb-8 grid gap-4 sm:grid-cols-2">
            {hasHourly && (
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-medium text-slate-500">
                  Attorney Hourly Rate in {where}
                </h3>
                <p className="mt-1 tabular-nums text-lg font-bold text-slate-900">
                  {formatCurrency(hourlyRate!.low)} – {formatCurrency(hourlyRate!.high)}
                  <span className="ml-2 text-sm font-normal text-slate-500">
                    / hour
                  </span>
                </p>
                <p className="mt-0.5 tabular-nums text-sm text-teal-700">
                  Median: {formatCurrency(hourlyRate!.median)}/hr
                </p>
              </div>
            )}
            {contingency && (
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-medium text-slate-500">
                  Attorney Contingency Fee
                </h3>
                <p className="mt-1 tabular-nums text-lg font-bold text-slate-900">
                  {contingency.low}% – {contingency.high}%{" "}
                  <span className="text-sm font-normal text-slate-500">
                    of any recovery
                  </span>
                </p>
                <p className="mt-0.5 text-sm text-slate-600">
                  Typical nationwide range, not specific to {where}. The dollar figures on this
                  page are estimated case expenses, not the attorney&apos;s fee.
                </p>
              </div>
            )}
            {typicalDuration && (
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-medium text-slate-500">
                  Typical Case Duration
                </h3>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {typicalDuration}
                </p>
                <p className="mt-0.5 text-sm text-slate-500">
                  {durationScope}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="mb-2 text-xl font-bold text-slate-900">
              Common {categoryName} Fees in {where}
            </h2>
            {hasGenericFigure && (
              <p className="mb-4 text-sm text-slate-600">
                {hasCheckedFee
                  ? `Lines marked Checked are confirmed for ${where} on the date shown. ${FILING_FEE_SCOPE} The other figures are typical nationwide ranges, not specific to ${where}: some are set federally and others vary by court, county or provider.`
                  : `These are typical nationwide ranges, not specific to ${where}: some are set federally and others vary by court, county or provider.`}
              </p>
            )}
            <ul className="space-y-2">
              {commonFees.map((fee, i) => {
                const verified = checkedFor(fee);
                return (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-teal-500" />
                    <span>
                      {fee}
                      {verified && " "}
                      {verified && (
                        <span className="block text-xs text-slate-500">
                          Checked {formatDate(verified.checkedOn, "day")}:{" "}
                          <FactSourceLinks sources={verified.sources} />
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <h2 className="mb-4 text-xl font-bold text-slate-900">
              What Affects {categoryName} Cost in {where}?
            </h2>
            {levers.length > 0 ? (
              <ul className="space-y-2 text-sm text-slate-700">
                {levers.map((lever) => (
                  <li key={lever} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-teal-500" />
                    {lever}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-600">
                Tier-by-tier figures for {where} are still being collected.
              </p>
            )}
          </div>
        </div>

        {/* U-05 (부속U §4/§5) — guide link, server-rendered inside this
            calculator-result-area section (curl/JS-off visible on every
            spoke page, unlike the client-only CostResult which only mounts
            after a user-driven calculation). */}
        <p className="mt-8 text-sm text-slate-500">
          New to how attorney fees work?{" "}
          <Link
            href="/how-legal-fees-work"
            className="font-medium text-teal-700 underline hover:text-teal-800"
          >
            Read the legal fees guide
          </Link>{" "}
          — hourly, flat, and contingency billing explained.
        </p>
      </div>
    </section>
  );
}
