import { Fragment } from "react";
import { formatCurrency, oneDecimal, proseState } from "@/lib/utils/format";
import { formatDate } from "@/lib/content-dates";
import { FILING_FEE_SCOPE } from "@/components/seo/divorce-fact-cell";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { Section } from "@/components/shared/section";
import { casePhrase, perCase } from "@/lib/constants/case-words";
import { figureBasis } from "@/lib/constants/matter-basis";
import { feeRow } from "@/lib/fee-lines";
import { verifiedFeeForLine } from "@/lib/verified-fees";
import { TEXT_LINK } from "@/lib/utils/styles";
import Link from "next/link";
import type { LegalCostData } from "@/lib/types";

interface CostDetailsSectionProps {
  categoryName: string;
  stateName: string;
  stateCode?: string;
  categorySlug?: string;
  commonFees: string[];
  /** All complexity rows for this pair: real data only, used for the levers list. */
  costs?: LegalCostData[];
}

export function CostDetailsSection({
  categoryName,
  stateName,
  stateCode,
  categorySlug,
  commonFees,
  costs = [],
}: CostDetailsSectionProps) {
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
  const contingency = moderate && moderate.hourlyRate.median <= 0 ? moderate.contingencyFee : null;

  const levers: string[] = [];
  const matter = categorySlug ?? "";
  const basis = figureBasis(matter);
  if (simple && moderate && complex && simple.costRange.median > 0) {
    levers.push(
      `${basis.isTotal ? "Kind of case" : `Estimated ${basis.nouns}`}: ${perCase(matter, {
        simple: formatCurrency(simple.costRange.median),
        moderate: formatCurrency(moderate.costRange.median),
        complex: formatCurrency(complex.costRange.median),
      })}. The last is ${oneDecimal(complex.costRange.median / simple.costRange.median)} times the first.`,
    );
  }
  if (contingency) {
    levers.push(
      `Fee arrangement: contingency, ${contingency.low}%–${contingency.high}% of any recovery ${casePhrase(matter, "moderate")} (a typical nationwide range, not specific to ${where}).`,
    );
  }
  if (simple && complex && moderate && [simple, moderate, complex].every((row) => row.hourlyRate.median > 0)) {
    levers.push(
      `Attorney rate: ${formatCurrency(simple.hourlyRate.low)}–${formatCurrency(
        complex.hourlyRate.high,
      )} an hour across the three cases, median ${formatCurrency(
        moderate.hourlyRate.median,
      )} ${casePhrase(matter, "moderate")}.`,
    );
  }
  const hoursSimple = impliedHours(simple);
  const hoursModerate = impliedHours(moderate);
  const hoursComplex = impliedHours(complex);
  if (hoursSimple && hoursModerate && hoursComplex) {
    levers.push(
      `Hours: if the whole estimate were lawyer time, it would be about ${perCase(matter, {
        simple: `${hoursSimple} hours`,
        moderate: hoursModerate,
        complex: hoursComplex,
      })}, each at its own median rate.`,
    );
  }

  const rows = commonFees.map((fee) => {
    const { name, amount, detail } = feeRow(fee);
    const verified = checkedFor(fee);
    return {
      name,
      amount,
      detail: (detail || verified) && (
        <Fragment>
          {detail && <span className="block">{detail}</span>}{" "}
          {verified && (
            <span className="block">
              Checked {formatDate(verified.checkedOn, "day")}: <FactSourceLinks sources={verified.sources} />
            </span>
          )}
        </Fragment>
      ),
    };
  });

  return (
    <>
      <Section id="common-fees" heading={`Common ${categoryName} Fees in ${where}`}>
        {hasGenericFigure && (
          <p className="mb-3 max-w-note text-sm text-slate-600">
            {hasCheckedFee
              ? `Lines marked Checked are confirmed for ${where} on the date shown. ${FILING_FEE_SCOPE} The other figures are typical nationwide ranges, not specific to ${where}: some are set federally and others vary by court, county or provider.`
              : `These are typical nationwide ranges, not specific to ${where}: some are set federally and others vary by court, county or provider.`}
          </p>
        )}
        <FeeSchedule caption={`Common ${categoryName} fees in ${where}`} rows={rows} className="max-w-read" />
      </Section>

      <Section id="cost-factors" heading={`What Affects ${categoryName} Cost in ${where}?`}>
        {levers.length > 0 ? (
          <ul className="max-w-read space-y-3 text-base text-slate-700">
            {levers.map((lever) => (
              <li key={lever}>{lever}</li>
            ))}
          </ul>
        ) : (
          <p className="max-w-read text-base text-slate-700">Figures for {where} are still being collected.</p>
        )}
        <p className="mt-4 max-w-note text-sm text-slate-600">
          New to how attorney fees work?{" "}
          <Link href="/how-legal-fees-work" className={TEXT_LINK}>
            Read the legal fees guide
          </Link>{" "}
          — hourly, flat, and contingency billing explained.
        </p>
      </Section>
    </>
  );
}
