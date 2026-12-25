import Link from "next/link";
import { formatCurrency } from "@/lib/utils/format";
import { FOCUS_RING } from "@/lib/utils/styles";
import { figureBasis } from "@/lib/constants/matter-basis";
import { stateWithTies, type CategoryStatRow, type StatState } from "@/lib/seo/statistics";

/** On phones a matter type and its average share a line; the other figures stand under it, name left and value right. */
const ROW = "grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 md:table-row";
const TH = "self-end py-2 text-sm font-semibold text-slate-700 md:px-2 md:py-3 md:align-bottom md:first:pl-0";
const TH_WIDE = `${TH} hidden md:table-cell`;
const TD = "md:table-cell md:px-2 md:py-3 md:align-top md:first:pl-0";
const MORE = `${TD} col-span-2 flex justify-between gap-x-4 leading-6 max-md:text-right`;
const LABEL = "shrink-0 text-slate-600 md:hidden";

interface StatisticsTableProps {
  rows: CategoryStatRow[];
}

function StateFigure({ state }: { state: StatState }) {
  const text = `${stateWithTies(state)}: ${formatCurrency(state.median)}`;
  if (!state.href) return <span className="tabular-nums text-slate-700">{text}</span>;
  return (
    <Link
      href={state.href}
      className={`inline-block tabular-nums text-teal-700 underline-offset-2 hover:underline ${FOCUS_RING} rounded-sm`}
    >
      {text}
    </Link>
  );
}

/**
 * CODE-04 — ranked data table for the /legal-cost-statistics page: national
 * average, highest-cost state, and lowest-cost state per legal-matter
 * category, sorted most-expensive-first. Server-rendered plain <Link>s
 * (no client JS) so the table content — and the AI-citation target it
 * represents — is present in the initial HTML response.
 */
export function StatisticsTable({ rows }: StatisticsTableProps) {
  return (
    <div>
      <table role="table" className="block w-full text-sm md:table">
        <caption className="sr-only">
          Average state median legal cost by matter type, with highest- and lowest-cost states
        </caption>
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={`${ROW} border-b border-slate-300`}>
            <th role="columnheader" scope="col" className={`${TH} text-left`}>
              Matter Type
            </th>
            <th role="columnheader" scope="col" className={`${TH} text-right`}>
              Average of State Medians
            </th>
            <th role="columnheader" scope="col" className={`${TH_WIDE} text-right`}>
              States
            </th>
            <th role="columnheader" scope="col" className={`${TH_WIDE} text-left md:pl-6`}>
              Highest-Cost State
            </th>
            <th role="columnheader" scope="col" className={`${TH_WIDE} text-left`}>
              Lowest-Cost State
            </th>
            <th role="columnheader" scope="col" className={`${TH_WIDE} text-right`}>
              High vs. Low
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="block divide-y divide-slate-200 md:table-row-group">
          {rows.map((row) => (
            <tr key={row.categorySlug} role="row" className={`${ROW} py-3`}>
              <td role="cell" className={`${TD} font-medium text-slate-900 max-md:pb-1 max-md:text-base`}>
                <Link
                  href={`/category/${row.categorySlug}`}
                  className={`text-teal-700 underline-offset-2 hover:underline ${FOCUS_RING} rounded-sm`}
                >
                  {row.categoryDisplayName}
                </Link>
                {!figureBasis(row.categorySlug).isTotal && (
                  <span className="font-normal text-slate-600">{figureBasis(row.categorySlug).tag}</span>
                )}
              </td>
              <td role="cell" className={`${TD} text-right font-semibold tabular-nums text-slate-900 max-md:text-base`}>
                {formatCurrency(row.nationalAverage)}
              </td>
              <td role="cell" className={`${MORE} text-right tabular-nums text-slate-700 max-md:order-last`}>
                <span className={LABEL}>States</span> {row.stateCount}
              </td>
              <td role="cell" className={`${MORE} md:pl-6`}>
                <span className={LABEL}>Highest-Cost State</span> <StateFigure state={row.highestState} />
              </td>
              <td role="cell" className={MORE}>
                <span className={LABEL}>Lowest-Cost State</span> <StateFigure state={row.lowestState} />
              </td>
              <td role="cell" className={`${MORE} text-right tabular-nums text-slate-700`}>
                <span className={LABEL}>High vs. Low</span> +{row.highVsLowPercent}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
