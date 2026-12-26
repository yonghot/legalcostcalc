"use client";

import { useRef, type FormEvent } from "react";
import Link from "next/link";
import { CATEGORIES } from "@/lib/constants/categories";
import { useEarlyInput } from "@/lib/hooks/use-early-input";
import { useKept } from "@/lib/hooks/use-kept";
import { searchSite, type CostPage, type SearchResult } from "@/lib/site-search";
import { FOCUS_RING, STANDALONE_LINK } from "@/lib/utils/styles";
import { calcBlocked } from "@/lib/visit-events";

const MATTERS: SearchResult[] = CATEGORIES.map((c) => ({ label: c.displayName, href: `/category/${c.slug}` }));

export function SearchResults({ asked, pages }: { asked: string; pages: readonly CostPage[] }) {
  const results = searchSite(asked, pages);
  const found = results.length > 0;
  return (
    <>
      <p role="status" className="mt-8 max-w-read text-base text-slate-700 [overflow-wrap:anywhere]">
        {found
          ? `Search results for "${asked}":`
          : asked
            ? `No matching cost pages found. Try a state name or one of our ${CATEGORIES.length} legal categories.`
            : `Browse ${CATEGORIES.length} legal matter types:`}
      </p>
      <ul aria-label={found ? "Search results" : "Legal matters"} className="mt-2">
        {(found ? results : MATTERS).map((r) => (
          <li key={r.href}>
            <Link href={r.href} className={STANDALONE_LINK}>
              {r.label}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Sensitive site: the words stay on the screen. In the address, the Google tag and the ad code would read them. */
export function SiteSearch({ pages }: { pages: readonly CostPage[] }) {
  const [asked, setAsked] = useKept("search|asked", "");
  const form = useRef<HTMLFormElement>(null);
  useEarlyInput(form);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const box = e.currentTarget.elements.namedItem("q") as HTMLInputElement;
    const words = box.value.trim();
    setAsked(words);
    // A phone's keyboard would stay over the results.
    box.blur();
    if (words && searchSite(words, pages).length === 0) calcBlocked("unmatched", "words");
  }

  return (
    <>
      <form ref={form} method="dialog" onSubmit={handleSubmit} data-visit-calc="site_search" className="mt-6 max-w-note">
        <label htmlFor="search-q" className="text-base font-semibold text-slate-900">
          State or legal matter
        </label>
        <div className="mt-1.5 flex gap-2">
          <input
            id="search-q"
            data-visit-field="words"
            name="q"
            type="search"
            autoComplete="off"
            defaultValue={asked}
            placeholder="e.g. Divorce cost in California"
            className={`h-11 min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 text-base text-slate-900 placeholder:text-slate-500 ${FOCUS_RING}`}
          />
          <button
            type="submit"
            className={`min-h-11 rounded-md bg-teal-700 px-5 text-base font-medium text-white transition-colors hover:bg-teal-800 ${FOCUS_RING}`}
          >
            Search
          </button>
        </div>
      </form>
      <SearchResults asked={asked} pages={pages} />
    </>
  );
}
