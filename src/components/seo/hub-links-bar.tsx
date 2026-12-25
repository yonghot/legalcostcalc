"use client";

import Link from "next/link";
import { STANDALONE_LINK } from "@/lib/utils/styles";
import { proseState } from "@/lib/utils/format";
import { trackEvent } from "@/lib/analytics";

interface HubLinksBarProps {
  stateSlug: string;
  stateName: string;
  categorySlug: string;
  categoryName: string;
}

function handleHubClick(linkUrl: string) {
  trackEvent("related_click", { link_module: "hub", link_url: linkUrl });
}

export function HubLinksBar({ stateSlug, stateName, categorySlug, categoryName }: HubLinksBarProps) {
  const links = [
    { href: `/${stateSlug}`, label: `All legal costs in ${proseState(stateName)}` },
    { href: `/category/${categorySlug}`, label: `${categoryName} cost by state` },
    ...(categorySlug === "divorce" ? [{ href: "/divorce-cost-by-state", label: "Uncontested vs. contested divorce cost" }] : []),
    ...(categorySlug === "personal-injury" ? [{ href: "/settlement-estimator", label: "How much of a settlement is left after fees" }] : []),
  ];

  return (
    <ul className="mt-6 flex flex-wrap gap-x-6">
      {links.map((link) => (
        <li key={link.href}>
          <Link href={link.href} onClick={() => handleHubClick(link.href)} className={STANDALONE_LINK}>
            {link.label}
          </Link>{" "}
        </li>
      ))}
    </ul>
  );
}
