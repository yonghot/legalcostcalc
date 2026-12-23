import { figureBasis } from "@/lib/constants/matter-basis";
import { vsMidpointLabel, type HubFigure } from "@/lib/seo/hub-figures";
import { formatCurrency, proseState } from "@/lib/utils/format";

interface HubComparisonTableProps {
  stateName: string;
  rows: readonly HubFigure[];
}

const TH = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500";
const TD = "py-1.5 md:table-cell md:px-4 md:py-3";
const LABEL = "block font-sans text-xs font-semibold uppercase tracking-wide text-slate-500 md:hidden";

export function HubComparisonTable({ stateName, rows }: HubComparisonTableProps) {
  const columns = [
    { label: stateName, value: (r: HubFigure) => formatCurrency(r.moderate) },
    { label: "Midpoint", value: (r: HubFigure) => formatCurrency(r.midpoint) },
    { label: "Difference", value: (r: HubFigure) => vsMidpointLabel(r.vsMidpointPercent) },
    { label: "Rank, high to low", value: (r: HubFigure) => `${r.rank} of ${r.rankedOutOf}` },
  ];
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <table className="block w-full text-sm md:table">
        <caption className="sr-only">
          Median estimate in {proseState(stateName)} against the midpoint of the state medians, by matter type
        </caption>
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-slate-100 bg-slate-50">
            <th scope="col" className={TH}>
              Legal matter
            </th>
            {columns.map((c) => (
              <th key={c.label} scope="col" className={TH}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="block divide-y divide-slate-100 md:table-row-group">
          {rows.map((row) => (
            <tr key={row.categorySlug} className="grid grid-cols-2 gap-x-4 px-4 py-3 md:table-row md:p-0">
              <th scope="row" className={`${TD} col-span-2 text-left font-medium text-slate-900`}>
                {`${row.matter}${figureBasis(row.categorySlug).tag}`}
              </th>
              {columns.map((c) => (
                <td key={c.label} className={`${TD} font-mono text-slate-700`}>
                  <span className={LABEL}>{c.label}</span> {c.value(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
