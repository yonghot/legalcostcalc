import { Metadata } from "next";
import Link from "next/link";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { PageHeader } from "@/components/shared/page-header";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { STATES } from "@/lib/constants/states";
import { CATEGORIES } from "@/lib/constants/categories";
import { INDEXED_PAGES } from "@/lib/index-policy";
import { buildMeta } from "@/lib/seo";
import { proseState } from "@/lib/utils/format";
import { FOCUS_RING, PAGE_WIDTH, STANDALONE_LINK } from "@/lib/utils/styles";

const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: "Search", href: "/search" },
];

interface PageProps {
  searchParams: Promise<{ q?: string }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { q } = await searchParams;
  return buildMeta({
    title: q ? `Search results for "${q}"` : "Search Legal Cost Pages",
    description:
      "Search LegalCostCalc for legal cost pages by state or matter type (divorce, DUI, bankruptcy, and more).",
    path: "/search",
    skipFit: true,
    robots: { index: false, follow: true },
  });
}

interface SearchResult {
  label: string;
  href: string;
}

const MATTERS: SearchResult[] = CATEGORIES.map((c) => ({ label: c.displayName, href: `/category/${c.slug}` }));

function search(query: string): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const named = (name: string) => {
    const n = name.toLowerCase();
    return n.includes(q) || new RegExp(`(^|[^a-z])${n}([^a-z]|$)`).test(q);
  };
  const states = STATES.filter((s) => named(s.name));
  const matters = CATEGORIES.filter((c) => [...c.displayName.split(" / "), c.slug.replaceAll("-", " ")].some(named));
  const inState = new Set(states.map((s) => s.code));
  const inMatter = new Set(matters.map((c) => c.slug));

  const pages = INDEXED_PAGES.filter(
    (p) =>
      (states.length > 0 || matters.length > 0) &&
      (states.length === 0 || inState.has(p.state.code)) &&
      (matters.length === 0 || inMatter.has(p.category.slug)),
  );
  const matches = pages.map((p) => ({
    label: `${p.category.displayName} Cost in ${proseState(p.state.name)}`,
    href: p.path,
  }));
  const hubs = [
    ...states.map((s) => ({ label: `Legal Costs in ${proseState(s.name)}`, href: `/${s.slug}` })),
    ...matters.map((c) => ({ label: `${c.displayName} Cost by State`, href: `/category/${c.slug}` })),
  ];
  return (states.length > 0 && matters.length > 0 ? [...matches, ...hubs] : [...hubs, ...matches]).slice(0, 25);
}

export default async function SearchPage({ searchParams }: PageProps) {
  const { q = "" } = await searchParams;
  const results = search(q);

  return (
    <div className="pb-16">
      <BreadcrumbSchema items={BREADCRUMBS} />
      <DisclaimerNote />
      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title={q ? <span className="[overflow-wrap:anywhere]">{`Search results for "${q}"`}</span> : "Search Legal Cost Pages"}
        />

        <form action="/search" method="get" className="mt-6 max-w-note">
          <label htmlFor="search-q" className="text-base font-semibold text-slate-900">
            State or legal matter
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="search-q"
              name="q"
              type="search"
              defaultValue={q}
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

        {results.length === 0 && (
          <p className="mt-8 max-w-read text-base text-slate-700">
            {q
              ? `No matching cost pages found. Try a state name or one of our ${CATEGORIES.length} legal categories.`
              : `Browse ${CATEGORIES.length} legal matter types:`}
          </p>
        )}
        <ul aria-label={results.length > 0 ? "Search results" : "Legal matters"} className={results.length > 0 ? "mt-8" : "mt-2"}>
          {(results.length > 0 ? results : MATTERS).map((r) => (
            <li key={r.href}>
              <Link href={r.href} className={STANDALONE_LINK}>
                {r.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
