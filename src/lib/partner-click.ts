import { trackEvent } from "@/lib/analytics";

export function trackPartnerClick(url: string, partner: string, place: "button" | "list" | "table" | "sponsor"): void {
  trackEvent("outbound_click", { link_domain: new URL(url).hostname || "tel", link_type: "affiliate", partner, place });
}
