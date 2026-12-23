import { Metadata } from "next";
import Link from "next/link";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { STATES } from "@/lib/constants/states";
import { CATEGORIES } from "@/lib/constants/categories";
import { INDEXED_PAGES } from "@/lib/index-policy";
import { buildMeta } from "@/lib/seo";
import { proseState } from "@/lib/utils/format";
import { FOCUS_RING } from "@/lib/utils/styles";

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
    <div>
      <BreadcrumbSchema items={[{ name: "Home", href: "/" }, { name: "Search", href: "/search" }]} />

      <section className="bg-gradient-to-b from-teal-50 to-white py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <DisclaimerNote />
          <Breadcrumbs
            className="mt-8 mb-4"
            items={[{ name: "Home", href: "/" }, { name: "Search", href: "/search" }]}
          />
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {q ? `Search results for "${q}"` : "Search Legal Cost Pages"}
          </h1>
          <p className="mt-3 text-lg text-slate-600">
            Find cost pages by state (e.g. &ldquo;California&rdquo;) or legal matter (e.g.
            &ldquo;Divorce&rdquo;).
          </p>

          <form action="/search" method="get" className="mt-6 flex max-w-md gap-2">
            <label htmlFor="search-q" className="sr-only">
              Search
            </label>
            <input
              id="search-q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="e.g. Divorce cost in Texas"
              className={`w-full rounded-md border border-slate-300 px-3 py-2 text-sm ${FOCUS_RING}`}
            />
            <button
              type="submit"
              className={`rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 ${FOCUS_RING}`}
            >
              Search
            </button>
          </form>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {q && results.length === 0 && (
            <p className="text-sm text-slate-500">
              No matching cost pages found. Try a state name or one of our{" "}
              {CATEGORIES.length} legal categories.
            </p>
          )}

          {results.length > 0 && (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {results.map((r) => (
                <li key={r.href}>
                  <Link
                    href={r.href}
                    className={`block px-4 py-3 text-sm font-medium text-slate-800 hover:bg-slate-50 hover:text-teal-700 ${FOCUS_RING}`}
                  >
                    {r.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {!q && (
            <div className="text-sm text-slate-500">
              <p>Browse {CATEGORIES.length} legal matter types:</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/category/${c.slug}`}
                    className={`rounded-full border border-slate-200 px-3 py-1 hover:border-teal-200 hover:text-teal-700 ${FOCUS_RING}`}
                  >
                    {c.displayName}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Disclaimer id="disclaimer" />
        </div>
      </section>
    </div>
  );
}
