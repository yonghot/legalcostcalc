import { FILING_FEE_SCOPE } from "@/components/seo/divorce-fact-cell";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { formatDate } from "@/lib/content-dates";
import type { AnswerBlock as AnswerBlockData } from "@/lib/seo/geo";

interface AnswerBlockProps {
  block: AnswerBlockData;
  /** Slightly denser spacing for the embed widget's smaller viewport. */
  compact?: boolean;
  /** This page has no cost-details section: say here what the fee lines cover and link the checked fee's source. */
  standalone?: boolean;
  /** The page already shows the question's answer, its date, the three tiers and their basis note above this block. */
  answered?: boolean;
}

export const PHONE_CELL =
  "max-sm:p-0 max-sm:before:block max-sm:before:font-sans max-sm:before:text-xs max-sm:before:font-normal max-sm:before:text-slate-500 max-sm:before:content-[attr(data-label)]";

/**
 * CODE-01 — server-rendered GEO answer block: query-phrased H2, a 40-60 word
 * answer paragraph with real computed numbers, a compact cost-breakdown
 * table, a cost-factor list, >=2 computed stats, one list of the sources
 * consulted, and a dated
 * freshness marker. Rendered as the FIRST content block on both the full
 * /[state]/[slug] page and the /embed/[state]/[slug] page so cited embeds
 * carry the same extractable passage (부속P §4 CODE-01).
 *
 * Pure server component — no client JS, so the structure is present in the
 * initial HTML response (verifiable via curl with JS disabled).
 */
export function AnswerBlock({ block, compact = false, standalone = false, answered = false }: AnswerBlockProps) {
  const {
    heading, answer, tableRows, factors, stats, sources, freshnessLabel, costBasisNote, feeNote, scopeNote,
    timingSources, checkedFee,
  } = block;

  return (
    <section className={compact ? "mb-6" : "border-b border-slate-100 bg-white py-10 sm:py-12"}>
      <div className={compact ? "" : "mx-auto max-w-4xl px-4 sm:px-6 lg:px-8"}>
        {!answered && (
          <>
            <h2 className={compact ? "text-lg font-bold text-slate-900" : "text-2xl font-bold text-slate-900"}>
              {heading}
            </h2>

            <p className="mt-3 text-base leading-relaxed text-slate-700">{answer}</p>

            {freshnessLabel && (
              <p className="mt-2 text-xs font-medium text-slate-500">{freshnessLabel}</p>
            )}
          </>
        )}

        {!answered && tableRows.length > 0 && (
          <div className="mt-6 overflow-x-auto">
            <table role="table" className="w-full border-collapse text-sm max-sm:block sm:min-w-[420px]">
              <caption className="sr-only">
                {heading} Estimates by case complexity
              </caption>
              <thead role="rowgroup" className="max-sm:sr-only">
                <tr role="row" className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th role="columnheader" scope="col" className="py-2 pr-4">
                    Complexity
                  </th>
                  <th role="columnheader" scope="col" className="py-2 pr-4">
                    Low
                  </th>
                  <th role="columnheader" scope="col" className="py-2 pr-4">
                    Median
                  </th>
                  <th role="columnheader" scope="col" className="py-2 pr-4">
                    High
                  </th>
                  <th role="columnheader" scope="col" className="py-2">
                    Typical Duration
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="max-sm:block">
                {tableRows.map((row) => (
                  <tr
                    key={row.complexity}
                    role="row"
                    className="border-b border-slate-100 max-sm:grid max-sm:grid-cols-3 max-sm:gap-x-3 max-sm:gap-y-1.5 max-sm:py-3"
                  >
                    <td role="cell" className="py-2 pr-4 font-medium text-slate-800 max-sm:col-span-3 max-sm:p-0">
                      {row.complexity}
                    </td>
                    <td role="cell" data-label="Low" className={`py-2 pr-4 tabular-nums text-slate-600 ${PHONE_CELL}`}>
                      {row.costLow}
                    </td>
                    <td role="cell" data-label="Median" className={`py-2 pr-4 tabular-nums font-semibold text-teal-700 ${PHONE_CELL}`}>
                      {row.costMedian}
                    </td>
                    <td role="cell" data-label="High" className={`py-2 pr-4 tabular-nums text-slate-600 ${PHONE_CELL}`}>
                      {row.costHigh}
                    </td>
                    <td role="cell" data-label="Typical Duration" className={`py-2 text-slate-600 max-sm:col-span-3 ${PHONE_CELL}`}>
                      {row.duration}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!answered && costBasisNote && <p className="mt-2 text-xs text-slate-500">{costBasisNote}</p>}

        {factors.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-slate-900">
              What affects this cost
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {factors.map((factor) => (
                <li key={factor}>{factor}</li>
              ))}
            </ul>
            {!standalone && factors.some((factor) => factor.includes("$")) && (
              <p className="mt-2 text-xs text-slate-500">{feeNote}</p>
            )}
            {standalone && (
              <p className="mt-2 text-xs text-slate-500">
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
            )}
          </div>
        )}

        {stats.length > 0 && (
          <ul className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
            {stats.map((stat) => (
              <li key={stat.text}>{stat.text}</li>
            ))}
          </ul>
        )}

        {sources.length > 0 && (
          <p className="mt-4 text-xs text-slate-500">
            Sources consulted (general references for this category, not matched to individual figures):{" "}
            {sources.map((source, i) => (
              <span key={source.url}>
                {i > 0 && ", "}
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-teal-700 underline hover:text-teal-800"
                >
                  {source.label}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}
