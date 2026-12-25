"use client";

import Link from "next/link";
import { FOCUS_RING } from "@/lib/utils/styles";
import { trackEvent } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/format";
import { DivorceFactCell } from "@/components/seo/divorce-fact-cell";
import type { DivorceFact } from "@/lib/services/divorce-court-facts-service";

export interface DivorceHubRow {
  key: string;
  stateName: string;
  href: string;
  /** Real "simple" (uncontested) complexity-tier median cost, or null if unavailable. */
  uncontested: number | null;
  /** Real "complex" (contested) complexity-tier median cost, or null if unavailable. */
  contested: number | null;
  filingFee: DivorceFact;
  residency: DivorceFact;
}

interface DivorceHubTableProps {
  rows: DivorceHubRow[];
}

/** On phones a state is one line of three columns, with its two court facts under it. */
const ROW = "grid grid-cols-[minmax(0,1fr)_5.75rem_5.25rem] gap-x-2 md:table-row";
const TH = "self-end py-2 text-sm font-semibold text-slate-700 md:px-2 md:py-3 md:align-bottom md:first:pl-0";
const TD = "md:table-cell md:px-2 md:py-3 md:align-top md:first:pl-0";
const NUMBER = `${TD} self-center text-right tabular-nums text-slate-900 max-md:text-base`;
const FACT = `${TD} col-span-3 max-md:pt-1.5 md:max-w-64`;
const LABEL = "text-sm text-slate-600 md:hidden";

function handleRowClick(linkUrl: string) {
  trackEvent("related_click", { link_module: "divorce_hub", link_url: linkUrl });
}

/**
 * K07 — the all-51-state divorce cost comparison table (uncontested vs.
 * contested), server-rendered plain <Link>s so the table is crawlable
 * without JS; "use client" only wires the click tracker, matching the
 * existing HubLinks (T07) pattern used by the state/category hub pages.
 */
export function DivorceHubTable({ rows }: DivorceHubTableProps) {
  return (
    <div className="md:overflow-x-auto">
      <table role="table" className="block w-full text-sm md:table md:min-w-full">
        <caption className="sr-only">
          Estimated divorce cost by state, with each state&apos;s court filing fee and residency
          requirement quoted from official pages
        </caption>
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={`${ROW} border-b border-slate-300`}>
            <th role="columnheader" scope="col" className={`${TH} text-left`}>
              State
            </th>
            <th role="columnheader" scope="col" className={`${TH} text-right`}>
              Uncontested (median)
            </th>
            <th role="columnheader" scope="col" className={`${TH} text-right`}>
              Contested (median)
            </th>
            <th role="columnheader" scope="col" className={`${TH} hidden text-left md:table-cell md:pl-6`}>
              Court filing fee
            </th>
            <th role="columnheader" scope="col" className={`${TH} hidden text-left md:table-cell`}>
              Residency requirement
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="block divide-y divide-slate-200 md:table-row-group">
          {rows.map((row) => {
            const neither = row.filingFee.status === "not-verified" && row.residency.status === "not-verified";
            return (
              <tr key={row.key} role="row" className={`${ROW} py-2`}>
                <td role="cell" className={`${TD} font-medium max-md:text-base`}>
                  <Link
                    href={row.href}
                    onClick={() => handleRowClick(row.href)}
                    className={`inline-flex items-center rounded-sm text-teal-700 underline-offset-2 hover:underline max-md:min-h-11 ${FOCUS_RING}`}
                  >
                    {row.stateName}
                  </Link>
                </td>
                <td role="cell" className={NUMBER}>
                  {row.uncontested != null ? formatCurrency(row.uncontested) : "—"}
                </td>
                <td role="cell" className={NUMBER}>
                  {row.contested != null ? formatCurrency(row.contested) : "—"}
                </td>
                <td role="cell" className={`${FACT} md:pl-6`}>
                  <span className={LABEL}>{neither ? "Court filing fee and residency requirement:" : "Court filing fee:"}</span>{" "}
                  <DivorceFactCell fact={row.filingFee} />
                </td>
                <td role="cell" className={`${FACT} ${neither ? "max-md:hidden" : ""}`}>
                  <span className={LABEL}>Residency requirement:</span>{" "}
                  <DivorceFactCell fact={row.residency} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
