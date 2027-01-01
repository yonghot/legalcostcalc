import { ChevronDown } from "lucide-react";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { FactDetail, lineAmount } from "@/components/seo/fact-group-section";
import type { StatTable } from "@/lib/seo/statistics";
import { FOCUS_RING } from "@/lib/utils/styles";

/** One figure open at a time (a shared details name), so a phone never gets a wide table. */
export function StatisticsTable({ table, open = false }: { table: StatTable; open?: boolean }) {
  return (
    <details id={table.id} name="figure" open={open} className="group/figure scroll-mt-20 border-b border-slate-300">
      <summary className={`flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-sm py-2 ${FOCUS_RING}`}>
        <span>
          <h2 className="text-lg font-semibold text-slate-900">{table.label}</h2>{" "}
          <span className="block text-sm text-slate-600">Read for {table.states.length} states</span>
        </span>
        <ChevronDown className="size-5 shrink-0 text-teal-700 transition-transform group-open/figure:rotate-180" aria-hidden="true" />
      </summary>
      <div className="pb-6">
        <p className="mb-3 max-w-read text-base text-slate-700">{table.what}</p>
        <FeeSchedule
          caption={`${table.label} by state`}
          className="max-w-4xl"
          rows={table.states.flatMap(({ name, slug, facts }) =>
            facts.map((fact) => ({
              name: fact.place ? `${name}, ${fact.place}` : name,
              href: `/${slug}`,
              amount: lineAmount(fact),
              detail: <FactDetail fact={fact} />,
            })),
          )}
        />
        {table.notRead.length > 0 && (
          <p className="mt-4 max-w-read text-sm text-slate-600">
            {table.id === "divorce-filing-fee" ? "No amount is listed for" : "No official figure here yet:"} {table.notRead.join(", ")}.
          </p>
        )}
      </div>
    </details>
  );
}
