"use client";

import Link from "next/link";
import { CARD_HOVER, FOCUS_RING } from "@/lib/utils/styles";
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

const TH = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500";
const TD = "block py-1.5 md:table-cell md:px-4 md:py-3 md:align-top";
const LABEL = "mb-0.5 block font-sans text-xs font-semibold uppercase tracking-wide text-slate-500 md:hidden";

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
    <div className="rounded-lg border border-slate-200 bg-white md:overflow-x-auto">
      <table className="block w-full text-sm md:table md:min-w-full">
        <caption className="sr-only">
          Estimated divorce cost by state, with each state&apos;s court filing fee and residency
          requirement quoted from official pages
        </caption>
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-slate-100 bg-slate-50">
            <th scope="col" className={TH}>
              State
            </th>
            <th scope="col" className={TH}>
              Uncontested (median)
            </th>
            <th scope="col" className={TH}>
              Contested (median)
            </th>
            <th scope="col" className={TH}>
              Court filing fee
            </th>
            <th scope="col" className={TH}>
              Residency requirement
            </th>
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">View details</span>
            </th>
          </tr>
        </thead>
        <tbody className="block divide-y divide-slate-100 md:table-row-group">
          {rows.map((row) => (
            <tr key={row.key} className="block px-4 py-3 transition-colors hover:bg-slate-50 md:table-row md:p-0">
              <td className={`${TD} font-medium text-slate-900`}>{row.stateName}</td>
              <td className={`${TD} font-mono text-slate-700`}>
                <span className={LABEL}>Uncontested (median)</span>
                {row.uncontested != null ? formatCurrency(row.uncontested) : "—"}
              </td>
              <td className={`${TD} font-mono text-slate-700`}>
                <span className={LABEL}>Contested (median)</span>
                {row.contested != null ? formatCurrency(row.contested) : "—"}
              </td>
              <td className={`${TD} md:max-w-64`}>
                <span className={LABEL}>Court filing fee</span>
                <DivorceFactCell fact={row.filingFee} />
              </td>
              <td className={`${TD} md:max-w-64`}>
                <span className={LABEL}>Residency requirement</span>
                <DivorceFactCell fact={row.residency} />
              </td>
              <td className={`${TD} md:text-right`}>
                <Link
                  href={row.href}
                  onClick={() => handleRowClick(row.href)}
                  className={`inline-flex min-h-11 items-center gap-1 rounded-md bg-teal-700 px-3 py-1.5 text-xs lg:min-h-9 font-medium text-white transition-colors hover:bg-teal-800 ${CARD_HOVER} ${FOCUS_RING}`}
                >
                  View details
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
