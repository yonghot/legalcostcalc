import Link from "next/link";
import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { caseCaption } from "@/lib/case-caption";
import { costFamilyKey, dateLabel, getFamilyDate, isOlderThanOneYear } from "@/lib/content-dates";
import { durationCaveat } from "@/lib/constants/divorce-timing";
import { coverageLine, figureBasis } from "@/lib/constants/matter-basis";
import { feeRow } from "@/lib/fee-lines";
import type { LegalCostData } from "@/lib/types";
import { PLEA_OR_TRIAL_BILLING } from "@/lib/next-steps";
import { formatCurrency, labelSources, proseState } from "@/lib/utils/format";
import { isSafeUrl } from "@/lib/utils/sanitize";
import { STANDALONE_LINK, TEXT_LINK } from "@/lib/utils/styles";
import { trackEvent } from "@/lib/analytics";

function handleSourceClick(url: string) {
  const linkDomain = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  })();
  trackEvent("outbound_click", { link_domain: linkDomain, link_type: "citation" });
}

// Hourly values are all 0 where attorneys charge a share of the recovery instead.
function attorneyRow(cost: LegalCostData, stateName: string): FeeScheduleRow {
  const { hourlyRate, contingencyFee } = cost;
  if (hourlyRate.low !== 0 || hourlyRate.median !== 0 || hourlyRate.high !== 0) {
    return {
      name: "Hourly Rate",
      amount: `${formatCurrency(hourlyRate.low)}-${formatCurrency(hourlyRate.high)}`,
      detail: `Median: ${formatCurrency(hourlyRate.median)}/hr`,
    };
  }
  if (!contingencyFee) return { name: "Attorney Fees", detail: "Contingency basis — see the fees below" };
  return {
    name: "Contingency Fee",
    amount: `${contingencyFee.low}% – ${contingencyFee.high}%`,
    detail: `Median: ${contingencyFee.median}% of any recovery. Typical nationwide range, not specific to ${proseState(stateName)}.`,
  };
}

interface AnswerPanelProps {
  cost: LegalCostData;
  categoryName: string;
  stateName: string;
  /** Shown before the visitor has agreed and pressed. */
  example?: boolean;
  /** The example is still shown beside another choice. */
  pending?: boolean;
  /** Name the matter and state in the words above the number. */
  namePlace?: boolean;
  /** Where "what makes it cost more or less" is answered: an id on this page, or the guide. */
  causesHref?: string;
  /** Where a bankruptcy page says what is paid before, with and after the filing. */
  timingHref?: string;
}

export function AnswerPanel({
  cost,
  categoryName,
  stateName,
  example = false,
  pending = false,
  namePlace = false,
  causesHref,
  timingHref,
}: AnswerPanelProps) {
  const basis = figureBasis(cost.category);
  const sources = cost.sources.filter(isSafeUrl);
  const dateRecord = getFamilyDate(costFamilyKey(cost.category));
  const rows: FeeScheduleRow[] = [
    attorneyRow(cost, stateName),
    ...cost.commonFees.map(feeRow),
    { name: "Typical Duration", amount: cost.typicalDuration, detail: durationCaveat(cost.stateCode, cost.category) },
  ];

  return (
    <div data-visit-section="answer" className="rounded-md bg-teal-50 p-3 sm:p-6">
      <h2 className="sr-only">
        {categoryName} {basis.heading} in {proseState(stateName)}
      </h2>
      <p className="text-base text-slate-700">
        {caseCaption({
          example,
          pending,
          namePlace,
          category: cost.category,
          stateCode: cost.stateCode,
          complexity: cost.complexity,
        })}
      </p>
      <p className="mt-3 text-base font-semibold text-slate-900">{basis.resultLabel}</p>
      <p
        data-visit-answer="cost_calculator"
        className={`text-5xl font-bold tabular-nums lg:text-6xl ${pending ? "text-slate-600" : "text-teal-700"}`}
      >
        {formatCurrency(cost.costRange.median)}
      </p>
      <p className="mt-1 text-base tabular-nums text-slate-700">
        Range {formatCurrency(cost.costRange.low)} to {formatCurrency(cost.costRange.high)}
      </p>
      <p className="mt-2 max-w-note text-sm text-slate-700">{coverageLine(cost.category, cost.complexity)}</p>
      <div className="flex flex-wrap gap-x-5">
        {timingHref && (
          <a href={timingHref} className={STANDALONE_LINK}>
            What is paid before filing
          </a>
        )}{" "}
        {causesHref && cost.category === "dui" && (
          <Link href={PLEA_OR_TRIAL_BILLING.href} className={STANDALONE_LINK}>
            {PLEA_OR_TRIAL_BILLING.title}
          </Link>
        )}{" "}
        {causesHref?.startsWith("#") ? (
          <a href={causesHref} className={STANDALONE_LINK}>
            What makes it cost more or less
          </a>
        ) : (
          causesHref && (
            <Link href={causesHref} className={STANDALONE_LINK}>
              Why two similar cases can cost different amounts
            </Link>
          )
        )}
      </div>

      <FeeSchedule caption="Attorney fee, common fees and duration for this kind of case" rows={rows} className="mt-4" />

      {sources.length < 2 && <p className="mt-3 text-sm text-slate-600">Estimated range (single source)</p>}
      {dateRecord && isOlderThanOneYear(dateRecord.date) && (
        <p className="mt-3 text-sm font-semibold text-amber-800">
          This data may be outdated. This page has not been updated in over a year.
        </p>
      )}
      {sources.length > 0 && (
        <p className="mt-3 text-sm leading-6 text-slate-600 [overflow-wrap:anywhere]">
          Data Sources:{" "}
          {labelSources(sources).map(({ url: source, label }, i) => (
            <span key={source}>
              {i > 0 && ", "}
              <a
                href={source}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleSourceClick(source)}
                className={TEXT_LINK}
              >
                {label}
              </a>
            </span>
          ))}
        </p>
      )}
      {dateRecord && <p className="mt-1 text-sm text-slate-600">{dateLabel(dateRecord)}</p>}
      <p className="mt-3 max-w-note text-sm text-slate-600">
        Simple, Moderate and Complex are our names for three kinds of case. They do not decide whether a real matter is legally
        simple or complex.
      </p>
    </div>
  );
}
