"use client";

import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { trackEvent } from "@/lib/analytics";

function handleHubClick(linkUrl: string) {
  trackEvent("related_click", { link_module: "hub", link_url: linkUrl });
}

interface HubLinksProps {
  rows: FeeScheduleRow[];
  caption: string;
  showCaption?: boolean;
  className?: string;
}

export function HubLinks(props: HubLinksProps) {
  return <FeeSchedule {...props} onLinkClick={handleHubClick} />;
}
