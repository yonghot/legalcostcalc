"use client";

import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { trackEvent } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/format";

export interface HubLinkRow {
  key: string;
  label: string;
  /** null for a row whose page we do not link. */
  href: string | null;
  /** Where the name links instead of `href`. */
  labelHref?: string;
  medianCost: number | null;
  detail?: HubLinkDetail;
}

export interface HubLinkDetail {
  simple: number;
  complex: number;
  low: number;
  high: number;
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

function scheduleRow({ label, href, labelHref, medianCost, detail }: HubLinkRow): FeeScheduleRow {
  return {
    name: label,
    amount: medianCost != null ? formatCurrency(medianCost) : null,
    href: labelHref ?? href ?? undefined,
    detail: detail && `Moderate range ${formatCurrency(detail.low)} to ${formatCurrency(detail.high)}`,
    figures: detail && [
      formatCurrency(detail.simple),
      formatCurrency(detail.complex),
      detail.hourly != null ? `${formatCurrency(detail.hourly)}/hr` : "Contingency",
    ],
  };
}

export function HubLinks({ rows, labelHeader, caption = "Cost comparison table", className }: HubLinksProps) {
  const detailed = rows.some((row) => row.detail);
  return (
    <FeeSchedule
      showCaption
      caption={caption}
      nameLabel={labelHeader}
      amountLabel={detailed ? "Moderate" : "Median Cost"}
      columns={detailed ? COLUMNS : undefined}
      rows={rows.map(scheduleRow)}
      onLinkClick={handleHubClick}
      className={className}
    />
  );
}
