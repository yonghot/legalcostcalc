import Link from "next/link";
import { aOrAn, formatCurrency, proseState, proseStates } from "@/lib/utils/format";
import { STANDALONE_LINK } from "@/lib/utils/styles";
import { buildBenchmarkSynthesis } from "@/lib/seo/geo";
import { sumFeeRanges, type FaqEntry } from "@/lib/seo/state-faq";
import { titleInSentence } from "@/lib/case-caption";
import { casePhrase, CASE_WORDS } from "@/lib/constants/case-words";
import { figureBasis, oneFigure } from "@/lib/constants/matter-basis";
import { getNationalMidpoint } from "@/lib/page-index";
import { isPlainAmount, verifiedFeeForLine } from "@/lib/verified-fees";
import { Section } from "@/components/shared/section";
import type { CategoryInfo } from "@/lib/types/category";
import type { StateInfo } from "@/lib/types/state";
import type { LegalCostData } from "@/lib/types";

interface CategoryEditorialProps {
  categoryInfo: CategoryInfo;
  stateInfo: StateInfo;
  /** All complexity rows for this (state, category) pair, real data only. */
  costs: LegalCostData[];
  /** Visible text only: never also emitted as FAQPage JSON-LD. */
  faqQuestions: FaqEntry[];
}

export function CategoryEditorial({ categoryInfo, stateInfo, costs, faqQuestions }: CategoryEditorialProps) {
  const moderate = costs.find((c) => c.complexity === "moderate");
  const simpleRow = costs.find((c) => c.complexity === "simple");
  const complexRow = costs.find((c) => c.complexity === "complex");
  const tierFigures =
    simpleRow && complexRow
      ? `The other two cases have medians of ${formatCurrency(simpleRow.costRange.median)} ${casePhrase(categoryInfo.slug, "simple")} (range ${formatCurrency(simpleRow.costRange.low)}–${formatCurrency(simpleRow.costRange.high)}) and ${formatCurrency(complexRow.costRange.median)} ${casePhrase(categoryInfo.slug, "complex")} (range ${formatCurrency(complexRow.costRange.low)}–${formatCurrency(complexRow.costRange.high)}).`
      : null;
  const notes = categoryInfo.costFormationNotes ?? [];
  const contingencyBilled = Boolean(moderate && moderate.hourlyRate.median <= 0 && moderate.contingencyFee);
  const basis = figureBasis(categoryInfo.slug);

  // Only fee lines with a dated primary source: the seed's ranges are the same in every state.
  const feeShares = (() => {
    if (!moderate || moderate.costRange.median <= 0) return [];
    return moderate.commonFees.flatMap((fee) => {
      const verified = verifiedFeeForLine(fee, stateInfo.code, categoryInfo.slug);
      if (!verified || !isPlainAmount(verified)) return [];
      const parsed = sumFeeRanges([fee]);
      if (!parsed) return [];
      const label = fee.replace(/\s*\([^)]*\)\s*$/, "").trim();
      const lowPct = (parsed.low / moderate.costRange.median) * 100;
      const highPct = (parsed.high / moderate.costRange.median) * 100;
      const fmt = (value: number) => (value < 1 ? value.toFixed(1) : String(Math.round(value)));
      return [
        `${label} ${
          parsed.low === parsed.high
            ? `is ${formatCurrency(parsed.low)}`
            : `runs ${formatCurrency(parsed.low)}–${formatCurrency(parsed.high)}`
        }, or ${
          fmt(lowPct) === fmt(highPct) ? `${fmt(lowPct)}%` : `${fmt(lowPct)}%–${fmt(highPct)}%`
        } of the ${stateInfo.name} median.`,
      ];
    });
  })();

  // One national baseline per page: the table midpoint the per-state analysis ranks against, not the average of state medians (r4-truth-R4-W06).
  const benchmarkSynthesis = buildBenchmarkSynthesis({
    categoryDisplayName: categoryInfo.displayName,
    noun: basis.noun,
    stateName: stateInfo.name,
    localMedian: moderate?.costRange.median,
    nationalAverage: getNationalMidpoint(categoryInfo.slug),
    baselineKind: "midpoint",
  });
  if (!moderate && notes.length === 0) {
    return null;
  }

  return (
    <>
      {notes.length > 0 && (
        <Section id="how-costs-work" heading={<>How {categoryInfo.displayName} Costs Work</>}>
          <div className="max-w-read space-y-4 text-base text-slate-700">
            {notes.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
            {basis.isTotal && <p>{oneFigure(categoryInfo.slug)}</p>}
          </div>
        </Section>
      )}

      {moderate && (
        <Section id="worked-example" heading={`Worked Example: ${categoryInfo.displayName} in ${proseState(stateInfo.name)}`}>
          <div className="max-w-read text-base text-slate-700">
            <p>
              {`Take ${aOrAn(categoryInfo.proseLabel)} ${categoryInfo.proseLabel} in ${proseState(stateInfo.name)}: ${titleInSentence(CASE_WORDS[categoryInfo.slug]!.moderate.title)}.`}{" "}
              The estimated median {basis.isTotal ? "total" : basis.noun} is{" "}
              <span className="tabular-nums">{formatCurrency(moderate.costRange.median)}</span>, with the estimated range
              running from <span className="tabular-nums">{formatCurrency(moderate.costRange.low)}</span> to{" "}
              <span className="tabular-nums">{formatCurrency(moderate.costRange.high)}</span>.
              {contingencyBilled &&
                " The attorney's own fee on a contingency matter is a percentage of any recovery and is not part of these dollar figures."}
              {tierFigures && ` ${tierFigures}`}
              {feeShares.length > 0 && " Fees with a dated primary source are sized against that median below."}
            </p>
            {feeShares.length > 0 && (
              <ul className="mt-3 space-y-2">
                {feeShares.map((share) => (
                  <li key={share}>{share}</li>
                ))}
              </ul>
            )}
            {benchmarkSynthesis && <p className="mt-3">{proseStates(benchmarkSynthesis)}</p>}
          </div>
        </Section>
      )}

      {faqQuestions.length > 0 && (
        <Section id="faq" heading="Frequently Asked Questions">
          <dl className="max-w-read space-y-6">
            {faqQuestions.map((faq, i) => (
              <div key={i}>
                <dt className="text-base font-semibold text-slate-900">{proseStates(faq.question)}</dt>
                <dd className="mt-2 text-base text-slate-700">
                  {proseStates(faq.answer)}{" "}
                  {faq.link && (
                    <span className="block">
                      {faq.link.href.startsWith("#") ? (
                        <a href={faq.link.href} className={STANDALONE_LINK}>{faq.link.label}</a>
                      ) : (
                        <Link href={faq.link.href} className={STANDALONE_LINK}>{faq.link.label}</Link>
                      )}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
    </>
  );
}
