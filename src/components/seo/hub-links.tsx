"use client";

import Link from "next/link";
import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { trackEvent } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/format";
import { STANDALONE_LINK } from "@/lib/utils/styles";

export interface HubLinkRow {
  key: string;
  /** Lets another page link to this row. */
  id?: string;
  label: string;
  /** null for a row whose page we do not link. */
  href: string | null;
  /** Where the name links instead of `href`. */
  labelHref?: string;
  medianCost: number | null;
  detail?: HubLinkDetail;
  /** A second link under the row. */
  below?: { href: string; label: string };
}

export interface HubLinkDetail {
  simple: number;
  complex: number;
  low: number;
  high: number;
  /** What the moderate case is, after the range: "with an interlock device and an expert". */
  moderateCase?: string;
  /** null when the matter is billed as a contingency percentage. */
  hourly: number | null;
}

interface HubLinksProps {
  rows: HubLinkRow[];
  /** Column head for the names, e.g. "Legal Matter" or "State". */
  labelHeader: string;
  caption?: string;
  className?: string;
}

const COLUMNS = ["Simple", "Complex", "Attorney rate (moderate)"];

function handleHubClick(linkUrl: string) {
  trackEvent("related_click", { link_module: "hub", link_url: linkUrl });
}

function scheduleRow({ id, label, href, labelHref, medianCost, detail, below }: HubLinkRow, rated: boolean): FeeScheduleRow {
  const range =
    detail &&
    [`Moderate range ${formatCurrency(detail.low)} to ${formatCurrency(detail.high)}`, detail.moderateCase].filter(Boolean).join(" ");
  return {
    id,
    name: label,
    amount: medianCost != null ? formatCurrency(medianCost) : null,
    href: labelHref ?? href ?? undefined,
    detail: below ? (
      <>
        <span className="block">{range}</span>{" "}
        {below.href.startsWith("#") ? (
          <a href={below.href} className={STANDALONE_LINK}>
            {below.label}
          </a>
        ) : (
          <Link href={below.href} className={STANDALONE_LINK}>
            {below.label}
          </Link>
        )}
      </>
    ) : (
      range
    ),
    figures: detail && [
      formatCurrency(detail.simple),
      formatCurrency(detail.complex),
      ...(rated ? [detail.hourly != null ? `${formatCurrency(detail.hourly)}/hr` : "Contingency"] : []),
    ],
  };
}

export function HubLinks({ rows, labelHeader, caption = "Cost comparison table", className }: HubLinksProps) {
  const detailed = rows.some((row) => row.detail);
  const rated = rows.some((row) => row.detail?.hourly != null);
  return (
    <FeeSchedule
      showCaption
      caption={caption}
      nameLabel={labelHeader}
      amountLabel={detailed ? "Moderate" : "Median Cost"}
      columns={detailed ? COLUMNS.slice(0, rated ? 3 : 2) : undefined}
      rows={rows.map((row) => scheduleRow(row, rated))}
      onLinkClick={handleHubClick}
      className={className}
    />
  );
}
