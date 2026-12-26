import { FILING_FEE_SCOPE } from "@/components/seo/divorce-fact-cell";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { formatDate } from "@/lib/content-dates";
import { feeLineText } from "@/lib/fee-lines";
import { TEXT_LINK } from "@/lib/utils/styles";
import type { AnswerBlock as AnswerBlockData } from "@/lib/seo/geo";

interface AnswerBlockProps {
  block: AnswerBlockData;
}

export const PHONE_CELL =
  "max-sm:p-0 max-sm:before:block max-sm:before:text-sm max-sm:before:font-normal max-sm:before:text-slate-500 max-sm:before:content-[attr(data-label)]";

/** The embed widget's text answer; it carries the same passage as the full page. */
export function AnswerBlock({ block }: AnswerBlockProps) {
  const {
    heading, answer, tableRows, factors, stats, sources, freshnessLabel, costBasisNote, scopeNote,
    timingSources, checkedFee,
  } = block;

  return (
    <section>
      <h2 className="text-xl font-bold text-slate-900">{heading}</h2>
      <p className="mt-3 max-w-read text-base text-slate-700">{answer}</p>
      {freshnessLabel && <p className="mt-2 text-sm text-slate-600">{freshnessLabel}</p>}

      {tableRows.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table role="table" className="w-full border-collapse text-sm max-sm:block sm:min-w-[420px]">
            <caption className="sr-only">
              {heading} Estimates by case complexity
            </caption>
            <thead role="rowgroup" className="max-sm:sr-only">
              <tr role="row" className="text-left text-slate-600">
                <th role="columnheader" scope="col" className="py-2 pr-4 font-normal">
                  Complexity
                </th>
                <th role="columnheader" scope="col" className="py-2 pr-4 text-right font-normal">
                  Low
                </th>
                <th role="columnheader" scope="col" className="py-2 pr-4 text-right font-normal">
                  Median
                </th>
                <th role="columnheader" scope="col" className="py-2 pr-4 text-right font-normal">
                  High
                </th>
                <th role="columnheader" scope="col" className="py-2 font-normal">
                  Typical Duration
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="max-sm:block">
              {tableRows.map((row) => (
                <tr key={row.complexity} role="row" className="max-sm:grid max-sm:grid-cols-3 max-sm:gap-x-3 max-sm:gap-y-1.5 max-sm:py-3">
                  <td role="cell" className="py-2 pr-4 text-slate-900 max-sm:col-span-3 max-sm:p-0">
                    {row.complexity}
                  </td>
                  <td role="cell" data-label="Low" className={`py-2 pr-4 text-right tabular-nums text-slate-700 ${PHONE_CELL}`}>
                    {row.costLow}
                  </td>
                  <td role="cell" data-label="Median" className={`py-2 pr-4 text-right tabular-nums font-semibold text-slate-900 ${PHONE_CELL}`}>
                    {row.costMedian}
                  </td>
                  <td role="cell" data-label="High" className={`py-2 pr-4 text-right tabular-nums text-slate-700 ${PHONE_CELL}`}>
                    {row.costHigh}
                  </td>
                  <td role="cell" data-label="Typical Duration" className={`py-2 text-slate-700 max-sm:col-span-3 ${PHONE_CELL}`}>
                    {row.duration}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {costBasisNote && <p className="mt-2 max-w-note text-sm text-slate-600">{costBasisNote}</p>}

      {factors.length > 0 && (
        <div className="mt-6">
          <h3 className="text-base font-semibold text-slate-900">What affects this cost</h3>
          <ul className="mt-2 max-w-read space-y-1 text-base text-slate-700">
            {factors.map((factor) => (
              <li key={factor}>{feeLineText(factor)}</li>
            ))}
          </ul>
          <p className="mt-2 max-w-note text-sm text-slate-600">
            {checkedFee && (
              <>
                Court filing fee checked {formatDate(checkedFee.checkedOn, "day")}:{" "}
                <FactSourceLinks sources={checkedFee.sources} />. {FILING_FEE_SCOPE}{" "}
              </>
            )}
            {scopeNote}
            {timingSources.length > 0 && (
              <>
                {" "}
                <FactSourceLinks sources={timingSources} />.
              </>
            )}
          </p>
        </div>
      )}

      {stats.length > 0 && (
        <ul className="mt-6 max-w-read space-y-2 text-base text-slate-700">
          {stats.map((stat) => (
            <li key={stat.text}>{stat.text}</li>
          ))}
        </ul>
      )}

      {sources.length > 0 && (
        <p className="mt-4 text-sm text-slate-600">
          Sources consulted (general references for this category, not matched to individual figures):{" "}
          {sources.map((source, i) => (
            <span key={source.url}>
              {i > 0 && ", "}
              <a href={source.url} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                {source.label}
              </a>
            </span>
          ))}
        </p>
      )}
    </section>
  );
}
