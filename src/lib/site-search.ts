import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { proseState } from "@/lib/utils/format";

export interface SearchResult {
  label: string;
  href: string;
}

/** An indexed cost page: state code, matter. */
export type CostPage = readonly [state: string, matter: string];

export function searchSite(query: string, pages: readonly CostPage[]): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const named = (name: string) => {
    const n = name.toLowerCase();
    return n.includes(q) || new RegExp(`(^|[^a-z])${n}([^a-z]|$)`).test(q);
  };
  const states = new Map(STATES.filter((s) => named(s.name)).map((s) => [s.code, s]));
  const matters = new Map(
    CATEGORIES.filter((c) => [...c.displayName.split(" / "), c.slug.replaceAll("-", " ")].some(named)).map((c) => [c.slug, c]),
  );

  const matches = pages.flatMap(([code, slug]) => {
    if (states.size === 0 && matters.size === 0) return [];
    if ((states.size > 0 && !states.has(code)) || (matters.size > 0 && !matters.has(slug))) return [];
    const state = STATES.find((s) => s.code === code)!;
    const matter = CATEGORIES.find((c) => c.slug === slug)!;
    return [{ label: `${matter.displayName} Cost in ${proseState(state.name)}`, href: `/${state.slug}/${slug}-cost` }];
  });
  const hubs = [
    ...[...states.values()].map((s) => ({ label: `Legal Costs in ${proseState(s.name)}`, href: `/${s.slug}` })),
    ...[...matters.values()].map((c) => ({ label: `${c.displayName} Cost by State`, href: `/category/${c.slug}` })),
  ];
  return (states.size > 0 && matters.size > 0 ? [...matches, ...hubs] : [...hubs, ...matches]).slice(0, 25);
}
