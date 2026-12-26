"use client";

import Link from "next/link";
import { CATEGORIES } from "@/lib/constants/categories";
import { isListedPage } from "@/lib/index-list";
import { STANDALONE_LINK } from "@/lib/utils/styles";
import { proseState } from "@/lib/utils/format";
import { trackEvent } from "@/lib/analytics";

interface RelatedMattersProps {
  stateSlug: string;
  stateName: string;
  /** Current category slug, excluded from suggestions. */
  categorySlug: string;
}

const MAX_LINKS = 5;
const MIN_LINKS = 3;

function handleRelatedClick(linkUrl: string) {
  trackEvent("related_click", { link_module: "result_related", link_url: linkUrl });
}

/** Keyed only on category and state, never on a calculator input or result (sensitive site). */
export function RelatedMatters({ stateSlug, stateName, categorySlug }: RelatedMattersProps) {
  const candidates = CATEGORIES.filter(
    (c) => c.slug !== categorySlug && isListedPage(`/${stateSlug}/${c.slug}-cost`),
  ).slice(0, MAX_LINKS);

  if (candidates.length < MIN_LINKS) return null;

  return (
    <section data-visit-section="related-matters" className="pt-4" aria-labelledby="related-matters-heading">
      <h2 id="related-matters-heading" className="text-xl font-semibold text-slate-900">
        More calculators
      </h2>
      <p className="mt-1 text-sm text-slate-600">Other legal matter costs in {proseState(stateName)}.</p>
      <ul className="mt-1 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
        {candidates.map((cat) => {
          const href = `/${stateSlug}/${cat.slug}-cost`;
          return (
            <li key={cat.slug}>
              <Link href={href} onClick={() => handleRelatedClick(href)} className={STANDALONE_LINK}>
                {cat.displayName} Cost
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
