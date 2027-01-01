"use client";

import type { MouseEvent, ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";

function onClick(event: MouseEvent) {
  const href = (event.target as Element).closest("a")?.getAttribute("href");
  if (href) trackEvent("related_click", { link_module: "hub", link_url: href });
}

/** Counts the clicks on a hub's links, so the table inside stays on the server. */
export function HubClicks({ children }: { children: ReactNode }) {
  return <div onClick={onClick}>{children}</div>;
}
