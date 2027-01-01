"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { recall, remember } from "@/lib/hooks/use-kept";
import { TEXT_LINK } from "@/lib/utils/styles";

const PAGES = { income: "/chapter-7-income-limits", estate: "/small-estate-affidavit" } as const;

interface CheckLinkProps {
  check: keyof typeof PAGES;
  stateCode: string;
  children: ReactNode;
}

/** Opens a check with the page's state chosen, in memory: the address must never carry a state. */
export function CheckLink({ check, stateCode, children }: CheckLinkProps) {
  const open = () => {
    trackEvent("related_click", { link_module: "inline", link_url: PAGES[check] });
    if (recall(`${check}|state`) === stateCode) return;
    remember(`${check}|state`, stateCode);
    remember(`${check}|check`, null);
    remember(`${check}|changed`, false);
  };
  return (
    <Link href={PAGES[check]} onClick={open} className={TEXT_LINK}>
      {children}
    </Link>
  );
}
