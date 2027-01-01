"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { recall, remember } from "@/lib/hooks/use-kept";
import { TEXT_LINK } from "@/lib/utils/styles";

const PAGE = "/chapter-7-income-limits";

/** Opens the income check with the page's state chosen, in memory: the address must never carry a state. */
export function IncomeLineLink({ stateCode, children }: { stateCode: string; children: ReactNode }) {
  const open = () => {
    trackEvent("related_click", { link_module: "inline", link_url: PAGE });
    if (recall("income|state") === stateCode) return;
    remember("income|state", stateCode);
    remember("income|check", null);
    remember("income|changed", false);
  };
  return (
    <Link href={PAGE} onClick={open} className={TEXT_LINK}>
      {children}
    </Link>
  );
}
