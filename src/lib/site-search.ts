import { CATEGORIES, hubTitle } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { proseState } from "@/lib/utils/format";
import type { StateInfo } from "@/lib/types";

export interface SearchResult {
  label: string;
  href: string;
}

/** An indexed cost page: state code, matter. */
export type CostPage = readonly [state: string, matter: string];

interface Topic {
  words: RegExp;
  /** Where it leads when neither a state nor a matter is named. */
  general: readonly SearchResult[];
  /** The state's matter pages that hold it, and the section there. */
  matters: readonly string[];
  matterSection: string;
  /** The section of a state's own page. */
  stateSection: string;
  /** A page with a row for every state, for a figure the state's own page does not show. */
  stateTable?: string;
  stateLabel: string;
}

const TOPICS: readonly Topic[] = [
  {
    words: /hourly|per hour|an hour|lawyer rate|attorney rate/,
    general: [
      { label: "How legal fees work, with hourly rates", href: "/how-legal-fees-work" },
      { label: "Calculator: hours times your state's average rate", href: "/" },
    ],
    matters: ["divorce", "bankruptcy"],
    matterSection: "",
    stateSection: "",
    stateLabel: "Lawyer's hourly rate and court figures",
  },
  {
    words: /filing fee|court fee/,
    general: [
      { label: "Divorce filing fee by state", href: "/divorce-cost-by-state" },
      { label: "Bankruptcy court fees and exemptions by state", href: "/category/bankruptcy" },
    ],
    matters: ["divorce", "bankruptcy"],
    matterSection: "#court-fees",
    stateSection: "",
    stateLabel: "Court fees and limits",
  },
  {
    words: /waiv|cannot afford|can't afford/,
    general: [{ label: "Bankruptcy court fees and exemptions by state, with the Chapter 7 fee waiver", href: "/category/bankruptcy" }],
    matters: ["bankruptcy"],
    matterSection: "",
    stateSection: "#help",
    stateLabel: "Fee waiver and help with the cost",
  },
  {
    words: /income limit|income line|means test|median income|qualify/,
    general: [{ label: "Chapter 7 income limits by state, with a calculator", href: "/chapter-7-income-limits" }],
    matters: ["bankruptcy"],
    matterSection: "#chapter-7-income",
    stateSection: "",
    stateTable: "/chapter-7-income-limits",
    stateLabel: "Chapter 7 income limits",
  },
  {
    words: /chapter (?:7|13)\b/,
    general: [
      { label: "Bankruptcy court fees and exemptions by state", href: "/category/bankruptcy" },
      { label: "Chapter 7 income limits by state, with a calculator", href: "/chapter-7-income-limits" },
    ],
    matters: ["bankruptcy"],
    matterSection: "",
    stateSection: "",
    stateLabel: "Court fees and limits",
  },
  {
    words: /small estate|affidavit/,
    general: [{ label: "Small estate affidavit by state, with a check of the limit", href: "/small-estate-affidavit" }],
    matters: ["estate-planning"],
    matterSection: "#small-estates",
    stateSection: "",
    stateTable: "/small-estate-affidavit",
    stateLabel: "Small estate limit and form",
  },
  {
    words: /probate|\bwills\b|^will$|\ba will\b|\binherit/,
    general: [
      { label: "What a will, a living trust and probate cost", href: "/category/estate-planning" },
      { label: "Small estate affidavit by state, with a check of the limit", href: "/small-estate-affidavit" },
    ],
    matters: ["estate-planning"],
    matterSection: "#probate-costs",
    stateSection: "#home-and-estate",
    stateLabel: "Probate fee and small estate limit",
  },
  {
    words: /public defender/,
    general: [{ label: "Criminal defense costs and public defender fees by state", href: "/category/criminal-defense" }],
    matters: ["criminal-defense"],
    matterSection: "#public-defender",
    stateSection: "",
    stateLabel: "Court figures and help with the cost",
  },
  {
    words: /small claims/,
    general: [{ label: "Small claims limit by state", href: "/legal-cost-statistics#small-claims-limit" }],
    matters: [],
    matterSection: "",
    stateSection: "#going-to-court",
    stateLabel: "Small claims limit and going to court",
  },
];

function topicResults(
  q: string,
  states: readonly StateInfo[],
  named: ReadonlySet<string>,
  pages: readonly CostPage[],
): SearchResult[] {
  return TOPICS.filter((topic) => topic.words.test(q)).flatMap((topic) => {
    if (states.length === 0) return named.size > 0 ? [] : topic.general;
    const matters = named.size > 0 ? topic.matters.filter((slug) => named.has(slug)) : topic.matters;
    if (topic.stateTable && matters.length === 0) return [];
    return states.flatMap((state) => [
      ...matters.flatMap((slug) => {
        if (!pages.some(([code, matter]) => code === state.code && matter === slug)) return [];
        const { displayName } = CATEGORIES.find((c) => c.slug === slug)!;
        const href = `/${state.slug}/${slug}-cost${topic.matterSection}`;
        return [{ label: `${displayName} Cost in ${proseState(state.name)}`, href }];
      }),
      {
        label: `${topic.stateLabel} in ${proseState(state.name)}`,
        href: topic.stateTable ? `${topic.stateTable}#${state.slug}` : `/${state.slug}${topic.stateSection}`,
      },
    ]);
  });
}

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
    ...[...matters.values()].map((c) => ({ label: hubTitle(c.displayName), href: `/category/${c.slug}` })),
  ];
  const usual = states.size > 0 && matters.size > 0 ? [...matches, ...hubs] : [...hubs, ...matches];

  const seen = new Set<string>();
  return [...topicResults(q, [...states.values()], new Set(matters.keys()), pages), ...usual]
    .filter(({ href }) => {
      const page = href.split("#")[0]!;
      if (seen.has(page)) return false;
      seen.add(page);
      return true;
    })
    .slice(0, 25);
}
