import Link from "next/link";
import { incomeLine } from "@/lib/constants/chapter7-income";
import { STATES } from "@/lib/constants/states";
import { isIndexable } from "@/lib/index-policy";
import { formatCurrency } from "@/lib/utils/format";
import { peopleText } from "@/lib/utils/income-line";
import { FOCUS_RING } from "@/lib/utils/styles";

const SIZES = [1, 2, 3, 4] as const;
const HEAD = "py-3 align-bottom text-sm font-semibold text-slate-700";
const NAME = "inline-flex min-h-11 items-center md:min-h-6";

/** On phones each state is a block: its name, then the four amounts under their own labels. */
export function IncomeLineTable({ caption }: { caption: string }) {
  return (
    <table role="table" className="block w-full max-w-4xl md:table">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className="hidden md:table-header-group">
        <tr role="row" className="border-b border-slate-300">
          <th role="columnheader" scope="col" className={`${HEAD} pr-3 text-left`}>State</th>
          {SIZES.map((people) => (
            <th key={people} role="columnheader" scope="col" className={`${HEAD} pl-4 text-right`}>{peopleText(people)}</th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="block divide-y divide-slate-200 md:table-row-group">
        {[...STATES]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((state) => (
            <tr
              key={state.code}
              id={state.slug}
              role="row"
              className="grid scroll-mt-20 grid-cols-2 gap-x-2 gap-y-1 py-3 min-[360px]:grid-cols-[4.25rem_repeat(3,minmax(0,1fr))] md:table-row"
            >
              <th role="rowheader" scope="row" className="col-span-full text-left text-base font-semibold md:table-cell md:py-2 md:pr-3">
                {isIndexable(state.code, "bankruptcy") ? (
                  <Link
                    href={`/${state.slug}/bankruptcy-cost#chapter-7-income`}
                    className={`${NAME} rounded-sm text-teal-700 underline-offset-2 hover:underline ${FOCUS_RING}`}
                  >
                    {state.name}
                  </Link>
                ) : (
                  <span className={NAME}>{state.name}</span>
                )}
              </th>
              {SIZES.map((people) => (
                <td key={people} role="cell" className="text-base tabular-nums tracking-tight text-slate-900 md:table-cell md:tracking-normal md:py-2 md:pl-4 md:text-right">
                  <span className="block text-sm tracking-normal text-slate-600 md:hidden">{peopleText(people)}</span>{" "}
                  {formatCurrency(incomeLine(state.code, people))}
                </td>
              ))}
            </tr>
          ))}
      </tbody>
    </table>
  );
}
