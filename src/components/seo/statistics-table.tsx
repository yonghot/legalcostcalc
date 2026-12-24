import Link from "next/link";
import { formatCurrency } from "@/lib/utils/format";
import { FOCUS_RING } from "@/lib/utils/styles";
import { figureBasis } from "@/lib/constants/matter-basis";
import { stateWithTies, type CategoryStatRow, type StatState } from "@/lib/seo/statistics";

const TH = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500";
const TD = "py-1.5 md:table-cell md:px-4 md:py-3";
const LABEL = "block font-sans text-xs font-semibold uppercase tracking-wide text-slate-500 md:hidden";

interface StatisticsTableProps {
  rows: CategoryStatRow[];
}

function StateFigure({ state }: { state: StatState }) {
  const text = `${stateWithTies(state)}: ${formatCurrency(state.median)}`;
  if (!state.href) return <span className="font-mono text-slate-700">{text}</span>;
  return (
    <Link
      href={state.href}
      className={`font-mono text-slate-700 hover:text-teal-700 hover:underline ${FOCUS_RING} rounded-sm`}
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
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <table className="block w-full text-sm md:table">
        <caption className="sr-only">
          Average state median legal cost by matter type, with highest- and lowest-cost states
        </caption>
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-slate-100 bg-slate-50">
            <th scope="col" className={TH}>
              Matter Type
            </th>
            <th scope="col" className={TH}>
              Average of State Medians
            </th>
            <th scope="col" className={TH}>
              States
            </th>
            <th scope="col" className={TH}>
              Highest-Cost State
            </th>
            <th scope="col" className={TH}>
              Lowest-Cost State
            </th>
            <th scope="col" className={TH}>
              High vs. Low
            </th>
          </tr>
        </thead>
        <tbody className="block divide-y divide-slate-100 md:table-row-group">
          {rows.map((row) => (
            <tr
              key={row.categorySlug}
              className="grid grid-cols-2 gap-x-4 px-4 py-3 transition-colors hover:bg-slate-50 md:table-row md:p-0"
            >
              <td className={`${TD} col-span-2 font-medium text-slate-900`}>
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
              <td className={`${TD} font-mono font-semibold text-slate-800`}>
                <span className={LABEL}>Average of State Medians</span>{" "}
                {formatCurrency(row.nationalAverage)}
              </td>
              <td className={`${TD} font-mono text-slate-600`}>
                <span className={LABEL}>States</span> {row.stateCount}
              </td>
              <td className={TD}>
                <span className={LABEL}>Highest-Cost State</span> <StateFigure state={row.highestState} />
              </td>
              <td className={TD}>
                <span className={LABEL}>Lowest-Cost State</span> <StateFigure state={row.lowestState} />
              </td>
              <td className={`${TD} col-span-2 font-mono text-slate-600`}>
                <span className={LABEL}>High vs. Low</span> +{row.highVsLowPercent}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
