"use client";

import Link from "next/link";
import { CARD_HOVER, FOCUS_RING } from "@/lib/utils/styles";
import { trackEvent } from "@/lib/analytics";
import { formatCurrency, formatCurrencyRange } from "@/lib/utils/format";

export interface HubLinkRow {
  key: string;
  label: string;
  /** null for a row whose page we do not link. */
  href: string | null;
  /** Makes the label the row's only link. */
  labelHref?: string;
  /** Real per-row moderate-complexity median cost (the hub table's unique content). */
  medianCost: number | null;
  detail?: HubLinkDetail;
}

export interface HubLinkDetail {
  simple: number;
  complex: number;
  low: number;
  high: number;
  /** Moderate-complexity median attorney rate; null when the matter is billed as a contingency percentage. */
  hourly: number | null;
}

interface HubLinksProps {
  rows: HubLinkRow[];
  /** Column header for the `label` field, e.g. "Legal Matter" or "State". */
  labelHeader: string;
  caption?: string;
}

const TH = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500";
const TD = "py-1.5 md:table-cell md:px-4 md:py-3";
const LABEL = "block font-sans text-xs font-semibold uppercase tracking-wide text-slate-500 md:hidden";

function handleHubClick(linkUrl: string) {
  trackEvent("related_click", { link_module: "hub", link_url: linkUrl });
}

function DetailsLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      onClick={() => handleHubClick(href)}
      className={`inline-flex min-h-11 items-center gap-1 rounded-md bg-teal-700 px-3 py-1.5 text-xs lg:min-h-9 font-medium text-white transition-colors hover:bg-teal-800 ${CARD_HOVER} ${FOCUS_RING}`}
    >
      View details
      <span className="sr-only">
        {" "}
        for {label}
      </span>
    </Link>
  );
}

function LabelLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      onClick={() => handleHubClick(href)}
      className={`inline-flex min-h-11 items-center rounded-sm text-teal-700 underline-offset-2 hover:underline lg:min-h-9 ${FOCUS_RING}`}
    >
      {label}
    </Link>
  );
}

/**
 * T07 hub data table — the REAL per-row price comparison that makes a hub
 * page's unique content (not filler). Server-rendered plain <Link>s so the
 * table is crawlable without JS; "use client" only wires the click tracker.
 */
export function HubLinks({ rows, labelHeader, caption = "Cost comparison table" }: HubLinksProps) {
  const detailed = rows.some((row) => row.detail);
  const buttons = rows.some((row) => row.href && !row.labelHref);
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <table className="block w-full text-sm md:table">
        <caption className="sr-only">{caption}</caption>
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-slate-100 bg-slate-50">
            <th scope="col" className={TH}>
              {labelHeader}
            </th>
            {detailed && (
              <th scope="col" className={TH}>
                Simple
              </th>
            )}
            <th scope="col" className={TH}>
              {detailed ? "Moderate, with range" : "Median Cost"}
            </th>
            {detailed && (
              <>
                <th scope="col" className={TH}>
                  Complex
                </th>
                <th scope="col" className={TH}>
                  Attorney rate (moderate)
                </th>
              </>
            )}
            {buttons && (
              <th scope="col" className="px-4 py-3">
                <span className="sr-only">View</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="block divide-y divide-slate-100 md:table-row-group">
          {rows.map((row) => (
            <tr
              key={row.key}
              className="grid grid-cols-2 gap-x-4 px-4 py-3 transition-colors hover:bg-slate-50 md:table-row md:p-0"
            >
              <td className={`${TD} col-span-2 font-medium text-slate-900`}>
                {row.labelHref ? <LabelLink href={row.labelHref} label={row.label} /> : row.label}
              </td>
              {row.detail && (
                <td className={`${TD} tabular-nums text-slate-700`}>
                  <span className={LABEL}>Simple</span>{" "}
                  {formatCurrency(row.detail.simple)}
                </td>
              )}
              <td className={`${TD} tabular-nums text-slate-700`}>
                {row.detail && <span className={LABEL}>Moderate, with range</span>}{" "}
                <span className={row.detail ? "block font-semibold text-teal-700" : undefined}>
                  {row.medianCost != null ? formatCurrency(row.medianCost) : "—"}
                </span>{" "}
                {row.detail && (
                  <span className="block text-xs text-slate-600">
                    {formatCurrencyRange(row.detail.low, row.detail.high)}
                  </span>
                )}
              </td>
              {row.detail && (
                <>
                  <td className={`${TD} tabular-nums text-slate-700`}>
                    <span className={LABEL}>Complex</span>{" "}
                    {formatCurrency(row.detail.complex)}
                  </td>
                  <td className={`${TD} tabular-nums text-slate-700`}>
                    <span className={LABEL}>Attorney rate (moderate)</span>{" "}
                    {row.detail.hourly != null ? `${formatCurrency(row.detail.hourly)}/hr` : "Contingency"}
                  </td>
                </>
              )}
              {buttons && (
                <td className={row.href ? `${TD} col-span-2 md:text-right` : "hidden md:table-cell"}>
                  {row.href && <DetailsLink href={row.href} label={row.label} />}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
