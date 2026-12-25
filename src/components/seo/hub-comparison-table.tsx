import { figureBasis } from "@/lib/constants/matter-basis";
import { vsMidpointLabel, type HubFigure } from "@/lib/seo/hub-figures";
import { formatCurrency, proseState } from "@/lib/utils/format";

interface HubComparisonTableProps {
  stateName: string;
  rows: readonly HubFigure[];
}

const TH = "px-2 py-3 text-left align-bottom text-sm font-semibold text-slate-700 first:pl-0";
const TD = "py-1 md:table-cell md:px-2 md:py-3 md:align-top md:first:pl-0";
const LABEL = "block text-sm text-slate-600 md:hidden";

export function HubComparisonTable({ stateName, rows }: HubComparisonTableProps) {
  const columns = [
    { label: stateName, value: (r: HubFigure) => formatCurrency(r.moderate) },
    { label: "Midpoint", value: (r: HubFigure) => formatCurrency(r.midpoint) },
    { label: "Difference", value: (r: HubFigure) => vsMidpointLabel(r.vsMidpointPercent) },
    { label: "Rank, high to low", value: (r: HubFigure) => `${r.rank} of ${r.rankedOutOf}` },
  ];
  return (
    <div>
      <table className="block w-full text-sm md:table">
        <caption className="sr-only">
          Median estimate in {proseState(stateName)} against the midpoint of the state medians, by matter type
        </caption>
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-slate-300">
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
        <tbody className="block divide-y divide-slate-200 md:table-row-group">
          {rows.map((row) => (
            <tr key={row.categorySlug} className="grid grid-cols-2 gap-x-4 py-3 md:table-row md:p-0">
              <th scope="row" className={`${TD} col-span-2 text-left font-medium text-slate-900`}>
                {`${row.matter}${figureBasis(row.categorySlug).tag}`}
              </th>
              {columns.map((c) => (
                <td key={c.label} className={`${TD} tabular-nums text-slate-700`}>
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
