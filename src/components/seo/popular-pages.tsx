import type { ReactNode } from "react";
import Link from "next/link";
import { proseState } from "@/lib/utils/format";
import { STANDALONE_LINK } from "@/lib/utils/styles";
import type { TrafficPage } from "@/lib/top-traffic";

interface PopularPagesProps {
  heading: string;
  intro: ReactNode;
  pages: TrafficPage[];
  className?: string;
}

export function PopularPages({ heading, intro, pages, className }: PopularPagesProps) {
  if (pages.length === 0) return null;

  return (
    <section aria-labelledby="popular-pages-heading" data-visit-section="popular-pages" className={className}>
      <h2 id="popular-pages-heading" className="text-2xl font-bold text-slate-900">
        {heading}
      </h2>
      <p className="mt-3 max-w-read text-base text-slate-700">{intro}</p>
      <ul className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
        {pages.map((page) => (
          <li key={page.path}>
            <Link href={page.path} className={STANDALONE_LINK}>
              {page.categoryName} cost in {proseState(page.stateName)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
