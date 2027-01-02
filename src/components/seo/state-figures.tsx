import Link from "next/link";
import { HubClicks } from "@/components/seo/hub-clicks";
import { rangeText } from "@/components/shared/fee-schedule";
import type { StateTable } from "@/lib/seo/state-table";
import { FOCUS_RING, STANDALONE_LINK } from "@/lib/utils/styles";

const HEAD = "py-3 align-bottom text-sm font-semibold text-slate-700";

/** One line per state with short figures; on phones a block, each figure under its own label. A state with none is a link below. */
export function StateFigures({ caption, table: { columns, rows } }: { caption: string; table: StateTable }) {
  const empty = rows.filter(({ cells }) => !cells.some(Boolean));
  return (
    <HubClicks>
      <table role="table" className="block w-full max-w-4xl md:table">
        <caption className="sr-only">{caption}</caption>
        <thead role="rowgroup" className="hidden md:table-header-group">
          <tr role="row" className="border-b border-slate-300">
            <th role="columnheader" scope="col" className={`${HEAD} pr-4 text-left`}>State</th>
            {columns.map((column) => (
              <th key={column} role="columnheader" scope="col" className={`${HEAD} pl-4 text-left`}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block divide-y divide-slate-200 md:table-row-group">
          {rows.filter((row) => !empty.includes(row)).map(({ slug, name, href, cells }) => (
            <tr key={slug} id={slug} role="row" className="grid scroll-mt-20 grid-cols-2 gap-x-4 gap-y-1 py-3 md:table-row">
              <th role="rowheader" scope="row" className="col-span-full text-left text-base font-semibold md:table-cell md:whitespace-nowrap md:py-2 md:pr-4 md:align-top">
                <Link
                  href={href}
                  className={`inline-flex min-h-11 items-center rounded-sm text-teal-700 underline-offset-2 hover:underline md:min-h-6 ${FOCUS_RING}`}
                >
                  {name}
                </Link>
              </th>
              {cells.map((cell, index) => (
                <td key={columns[index]} role="cell" className="min-w-0 even:last:col-span-full text-base tabular-nums text-slate-900 md:table-cell md:py-2 md:pl-4 md:align-top">
                  <span className="block text-sm text-slate-600 md:hidden">{columns[index]}</span>{" "}
                  {cell ? rangeText(cell) : "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {empty.length > 0 && (
        <>
          <p className="mt-6 text-base text-slate-700">No official figure here yet:</p>
          <ul className="flex flex-wrap gap-x-5">
            {empty.map(({ slug, name, href }) => (
              <li key={slug} id={slug} className="scroll-mt-20">
                <Link href={href} className={STANDALONE_LINK}>
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </HubClicks>
  );
}
