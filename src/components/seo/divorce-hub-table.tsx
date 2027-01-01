"use client";

import Link from "next/link";
import { FOCUS_RING } from "@/lib/utils/styles";
import { trackEvent } from "@/lib/analytics";
import { FactDetail } from "@/components/seo/fact-group-section";
import type { OfficialFact } from "@/lib/services/official-facts-service";

export interface DivorceHubRow {
  key: string;
  slug: string;
  stateName: string;
  href: string;
  filingFee: readonly OfficialFact[];
  feeNote?: string;
  residency: readonly OfficialFact[];
  waiting: readonly OfficialFact[];
}

const COLUMNS = [
  ["filingFee", "Court filing fee"],
  ["residency", "Living in the state first"],
  ["waiting", "Waiting period"],
] as const;

/** On phones each state is a block: its name, then the three facts under their own labels. */
const ROW = "block md:table-row";
const TH = "py-3 pr-3 text-left align-bottom text-sm font-semibold text-slate-700";
const TD = "block max-md:pt-2 md:table-cell md:w-[30%] md:py-3 md:pr-3 md:align-top";

function handleRowClick(linkUrl: string) {
  trackEvent("related_click", { link_module: "divorce_hub", link_url: linkUrl });
}

export function DivorceHubTable({ rows }: { rows: DivorceHubRow[] }) {
  return (
    <table role="table" className="block w-full md:table">
      <caption className="sr-only">Divorce court filing fee, residency rule and waiting period by state</caption>
      <thead role="rowgroup" className="hidden md:table-header-group">
        <tr role="row" className="border-b border-slate-300">
          <th role="columnheader" scope="col" className={TH}>
            State
          </th>
          {COLUMNS.map(([key, label]) => (
            <th key={key} role="columnheader" scope="col" className={TH}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="block divide-y divide-slate-200 md:table-row-group">
        {rows.map((row) => (
          <tr key={row.key} id={row.slug} role="row" className={`${ROW} scroll-mt-20 py-3`}>
            <td role="cell" className="block text-base font-semibold md:table-cell md:py-3 md:pr-3 md:align-top">
              <Link
                href={row.href}
                onClick={() => handleRowClick(row.href)}
                className={`inline-flex min-h-11 items-center rounded-sm text-teal-700 underline-offset-2 hover:underline md:min-h-6 ${FOCUS_RING}`}
              >
                {row.stateName}
              </Link>
            </td>
            {COLUMNS.map(([key, label]) => (
              <td key={key} role="cell" className={TD}>
                <span className="block text-sm font-semibold text-slate-700 md:hidden">{label}</span>{" "}
                {row[key].length > 0 ? (
                  row[key].map((fact) => (
                    <FactDetail key={fact.id + (fact.place ?? "")} fact={fact} note={key === "filingFee" ? row.feeNote : undefined} />
                  ))
                ) : (
                  <span className="text-sm text-slate-600">{(key === "filingFee" && row.feeNote) || "No official figure here yet"}</span>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
