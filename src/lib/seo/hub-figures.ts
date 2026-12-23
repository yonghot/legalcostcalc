import {
  INDEXABLE_PAGES,
  PAGE_INDEX,
  getCategoryTierFigures,
  getCostSources,
  getNationalMidpoint,
  getTierFigures,
  hasUniqueData,
  type PageIndexEntry,
} from "@/lib/page-index";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { CASE_EXPENSE_MATTERS } from "@/lib/seo/statistics";
import { aOrAn, formatCurrency, labelSources, lowerKeepAcronyms } from "@/lib/utils/format";
import type { CategoryInfo } from "@/lib/types";

export interface HubFigure {
  stateCode: string;
  stateName: string;
  categorySlug: string;
  matter: string;
  href: string;
  simple: number;
  moderate: number;
  complex: number;
  low: number;
  high: number;
  hourly: { simple: number; moderate: number; complex: number } | null;
  midpoint: number;
  vsMidpointPercent: number;
  rank: number;
  rankedOutOf: number;
}

const BY_PATH = new Map<string, HubFigure | null>();

function buildFigure(page: PageIndexEntry): HubFigure | null {
  const { state, category } = page;
  const simple = getTierFigures(state.code, category.slug, "simple");
  const moderate = getTierFigures(state.code, category.slug, "moderate");
  const complex = getTierFigures(state.code, category.slug, "complex");
  const midpoint = getNationalMidpoint(category.slug);
  if (!simple || !moderate || !complex || !midpoint) return null;
  const peers = getCategoryTierFigures(category.slug, "moderate").filter((row) =>
    hasUniqueData(row.stateCode, category.slug),
  );
  return {
    stateCode: state.code,
    stateName: state.name,
    categorySlug: category.slug,
    matter: category.displayName,
    href: page.path,
    simple: simple.median,
    moderate: moderate.median,
    complex: complex.median,
    low: moderate.low,
    high: moderate.high,
    hourly:
      simple.hourlyMedian && moderate.hourlyMedian && complex.hourlyMedian
        ? { simple: simple.hourlyMedian, moderate: moderate.hourlyMedian, complex: complex.hourlyMedian }
        : null,
    midpoint,
    vsMidpointPercent: Math.round(((moderate.median - midpoint) / midpoint) * 100),
    rank: 1 + peers.filter((row) => row.median > moderate.median).length,
    rankedOutOf: peers.length,
  };
}

function figuresFor(pages: readonly PageIndexEntry[]): HubFigure[] {
  return pages.flatMap((page) => {
    if (!BY_PATH.has(page.path)) BY_PATH.set(page.path, buildFigure(page));
    const figure = BY_PATH.get(page.path);
    return figure ? [figure] : [];
  });
}

export function stateHubFigures(stateCode: string): HubFigure[] {
  return figuresFor(
    INDEXABLE_PAGES.filter((p) => p.state.code === stateCode).sort(
      (a, b) => a.category.sortOrder - b.category.sortOrder,
    ),
  );
}

export function categoryHubFigures(categorySlug: string): HubFigure[] {
  return figuresFor(
    INDEXABLE_PAGES.filter((p) => p.category.slug === categorySlug).sort((a, b) =>
      a.state.name.localeCompare(b.state.name),
    ),
  );
}

export const hubLinkRow = (row: HubFigure, label: string) => ({
  key: row.href,
  label: isCaseExpense(row.categorySlug) && label !== row.stateName ? `${label} *` : label,
  href: row.href,
  medianCost: row.moderate,
  detail: {
    simple: row.simple,
    complex: row.complex,
    low: row.low,
    high: row.high,
    hourly: row.hourly?.moderate ?? null,
  },
});

export const CASE_EXPENSE_NOTE =
  "Personal injury figures are estimated case expenses, not attorney fees; the attorney's fee is a contingency percentage of any recovery.";

export const isCaseExpense = (categorySlug: string): boolean => CASE_EXPENSE_MATTERS.has(categorySlug);

export const proseState = (name: string): string => (name === "District of Columbia" ? `the ${name}` : name);

export function joinList(items: readonly string[]): string {
  if (items.length <= 2) return items.join(" and ");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function vsMidpointLabel(percent: number): string {
  if (percent === 0) return "within 1%";
  return `${percent > 0 ? "+" : "−"}${Math.abs(percent)}%`;
}

export const allHubFigures = (): HubFigure[] => CATEGORIES.flatMap((c) => categoryHubFigures(c.slug));

export interface HubSourceGroup {
  label: string;
  links: { url: string; label: string }[];
}

/** Sources every listed row cites come first; the rest are grouped by matter type. */
export function hubSources(rows: readonly HubFigure[]): HubSourceGroup[] {
  const cited = rows.map((r) => ({ matter: r.matter, urls: getCostSources(r.stateCode, r.categorySlug) }));
  const matters = [...new Set(cited.map((c) => c.matter))];
  const urlsOf = (list: typeof cited) => [...new Set(list.flatMap((c) => c.urls))];
  const labels = new Map(labelSources(urlsOf(cited)).map((s) => [s.url, s]));
  const inAll = (url: string) => cited.every((c) => c.urls.includes(url));
  const links = (urls: readonly string[]) => urls.map((url) => labels.get(url)!);
  const single = matters.length === 1;
  return [
    { label: single ? "Every state" : "Every matter type", links: links([...labels.keys()].filter(inAll)) },
    ...matters.map((matter) => ({
      label: single ? "Some states" : matter,
      links: links(urlsOf(cited.filter((c) => c.matter === matter)).filter((url) => !inAll(url))),
    })),
  ].filter((group) => group.links.length > 0);
}

const matterTypes = (n: number) => `${n} matter type${n === 1 ? "" : "s"}`;

export function missingMattersNote(stateCode: string, stateName: string): string | null {
  const missing = PAGE_INDEX.filter((p) => p.state.code === stateCode && !p.hasUniqueData).map((p) =>
    lowerKeepAcronyms(p.category.displayName),
  );
  if (missing.length === 0) return null;
  const [which, them] = missing.length === 1 ? ["that matter type", "it"] : ["those matter types", "them"];
  return (
    `Not listed here: ${joinList(missing)}. The modeled moderate-complexity figures for ${proseState(stateName)} are identical to ` +
    `another state's for ${which}, so this page leaves ${them} out. The calculator covers all ${matterTypes(CATEGORIES.length)}.`
  );
}

type TierKey = "simple" | "moderate" | "complex";

function spanOf(values: readonly number[]): { min: number; max: number } {
  return { min: Math.min(...values), max: Math.max(...values) };
}

function money({ min, max }: { min: number; max: number }): string {
  return min === max ? formatCurrency(min) : `${formatCurrency(min)} to ${formatCurrency(max)}`;
}

const tierSpan = (rows: readonly HubFigure[], tier: TierKey) => spanOf(rows.map((r) => r[tier]));

export const mattersAt = (rows: readonly HubFigure[], value: number) =>
  joinList(rows.filter((r) => r.moderate === value).map((r) => lowerKeepAcronyms(r.matter)));

export function stateLead(stateName: string, rows: readonly HubFigure[]): string {
  const { min, max } = tierSpan(rows, "moderate");
  const span =
    min === max
      ? `is ${formatCurrency(min)} for ${mattersAt(rows, min)}`
      : `runs from ${formatCurrency(min)} for ${mattersAt(rows, min)} to ${formatCurrency(max)} for ${mattersAt(rows, max)}`;
  return `Estimated legal costs for ${matterTypes(rows.length)} in ${proseState(stateName)}: the median estimate for a moderate-complexity case ${span}.`;
}

export function stateTierAnswer(stateName: string, rows: readonly HubFigure[]): string {
  const billed = rows.filter((r) => !isCaseExpense(r.categorySlug));
  const spans =
    `${money(tierSpan(billed, "simple"))} for a simple case, ${money(tierSpan(billed, "moderate"))} for a moderate one and ` +
    `${money(tierSpan(billed, "complex"))} for a complex one`;
  const scope =
    billed.length === rows.length
      ? `across the ${matterTypes(rows.length)} below.`
      : `across ${matterTypes(billed.length)}. Personal injury is left out of those ranges because its figures are case expenses, not attorney fees.`;
  return `It depends on the matter and how complex it is. In ${proseState(stateName)} the median estimate is ${spans}, ${scope}`;
}

export function stateHourlyAnswer(stateName: string, rows: readonly HubFigure[]): string | null {
  const rated = rows.flatMap((r) => (r.hourly ? [r.hourly] : []));
  if (rated.length === 0) return null;
  const span = (tier: TierKey) => money(spanOf(rated.map((h) => h[tier])));
  const where = proseState(stateName);
  return (
    `For a moderate-complexity case in ${where}, the estimates here use a median attorney rate of ${span("moderate")} an hour, ` +
    `depending on the matter type. The rate used is ${span("simple")} for simple cases and ${span("complex")} for complex ones. ` +
    `These rates are modeled from published national fee guides and rate surveys, not quoted by firms in ${where}.`
  );
}

const MIDPOINT = "the midpoint of the state medians";

export function midpointCounts(rows: readonly HubFigure[]): { above: number; below: number; level: number } {
  const above = rows.filter((r) => r.vsMidpointPercent > 0).length;
  const below = rows.filter((r) => r.vsMidpointPercent < 0).length;
  return { above, below, level: rows.length - above - below };
}

export function stateComparisonAnswer(stateName: string, rows: readonly HubFigure[]): string {
  const where = proseState(stateName);
  const { above, below, level } = midpointCounts(rows);
  const total = `${matterTypes(rows.length)}${rows.length < CATEGORIES.length ? " compared here" : ""}`;
  const every = rows.length === 1 ? "the one matter type below" : `all ${total}`;

  let verdict: string;
  if (above === rows.length) {
    verdict = `Yes, for ${every}: the median estimate in ${where} is above ${MIDPOINT}.`;
  } else if (below === rows.length) {
    verdict = `No. For ${every}, the median estimate in ${where} is below ${MIDPOINT}.`;
  } else {
    const parts: string[] = [];
    const add = (relation: string, count: number) => {
      if (count > 0) parts.push(`${relation} ${parts.length === 0 ? MIDPOINT : "it"} for ${count}`);
    };
    add("above", above);
    add("below", below);
    add("within 1% of", level);
    verdict = `It depends on the matter. Of the ${total}, the median estimate in ${where} is ${joinList(parts)}.`;
  }

  const widest = Math.max(...rows.map((r) => Math.abs(r.vsMidpointPercent)));
  if (widest === 0) return verdict;
  const gapIn = (direction: 1 | -1) => {
    const names = rows
      .filter((r) => r.vsMidpointPercent === widest * direction)
      .map((r) => lowerKeepAcronyms(r.matter));
    if (names.length === 0) return null;
    return `${widest}% ${direction > 0 ? "above" : "below"} the midpoint for ${joinList(names)}`;
  };
  const gaps = [gapIn(1), gapIn(-1)].filter((g): g is string => g !== null);
  return `${verdict} The widest gap is ${joinList(gaps)}.`;
}

export function stateScope(rows: readonly HubFigure[], dc = "DC"): string {
  const states = rows.filter((r) => r.stateCode !== "DC").length;
  return states === rows.length ? `${states} states` : `${states} states and ${dc}`;
}

export const allOrSomeStates = (rows: readonly HubFigure[], dc?: string): string =>
  `${rows.length === STATES.length ? "all " : ""}${stateScope(rows, dc)}`;

export const statesAt = (rows: readonly HubFigure[], tier: TierKey, value: number): string => {
  const at = rows.filter((r) => r[tier] === value);
  return at.length > 3 ? stateScope(at) : joinList(at.map((r) => proseState(r.stateName)));
};

export function categoryLead(category: CategoryInfo, rows: readonly HubFigure[]): string {
  const span = money(tierSpan(rows, "moderate"));
  const midpoint = `the midpoint (the median of the state medians) is ${formatCurrency(rows[0]!.midpoint)}`;
  return isCaseExpense(category.slug)
    ? `A moderate-complexity ${category.proseLabel} has a median case-expense estimate of ${span} depending on the state; ${midpoint}. The attorney's fee is separate: a contingency percentage of any recovery.`
    : `A moderate-complexity ${category.proseLabel} has a median cost estimate of ${span} depending on the state; ${midpoint}.`;
}

export const proseLabelWithArticle = (category: CategoryInfo): string =>
  `${aOrAn(category.proseLabel)} ${category.proseLabel}`;

const estimateWord = (category: CategoryInfo) => (isCaseExpense(category.slug) ? "case-expense estimate" : "estimate");

export function categoryTableAnswer(category: CategoryInfo, rows: readonly HubFigure[]): string {
  const { min, max } = tierSpan(rows, "moderate");
  return (
    `Across ${stateScope(rows)}, the median ${estimateWord(category)} for a moderate-complexity ${category.proseLabel} runs from ` +
    `${formatCurrency(min)} in ${statesAt(rows, "moderate", min)} to ${formatCurrency(max)} in ${statesAt(rows, "moderate", max)}. ` +
    `A simple case is estimated at ${money(tierSpan(rows, "simple"))} and a complex one at ${money(tierSpan(rows, "complex"))}.`
  );
}

const LAWYER_LABEL: Readonly<Record<string, string>> = {
  dui: "DUI",
  "real-estate": "real estate",
  "estate-planning": "estate planning and probate",
};

const lawyers = (category: CategoryInfo) =>
  `${LAWYER_LABEL[category.slug] ?? lowerKeepAcronyms(category.displayName)} lawyers`;

export const categoryHourlyQuestion = (category: CategoryInfo): string =>
  isCaseExpense(category.slug) ? `How do ${lawyers(category)} charge?` : `How much do ${lawyers(category)} charge per hour?`;

export function categoryHourlyAnswer(category: CategoryInfo, rows: readonly HubFigure[]): string {
  const rated = rows.flatMap((r) => (r.hourly ? [r.hourly] : []));
  if (rated.length === 0) {
    return "By a contingency percentage of any recovery rather than by the hour. The dollar figures on this page are estimated case expenses, not the attorney's fee.";
  }
  const span = (tier: TierKey) => money(spanOf(rated.map((h) => h[tier])));
  return (
    `For a moderate-complexity ${category.proseLabel}, the estimates here use a median attorney rate of ${span("moderate")} an hour, ` +
    `depending on the state. The rate used is ${span("simple")} for simple cases and ${span("complex")} for complex ones. ` +
    "These rates are modeled from published national fee guides and rate surveys, not quoted by firms in each state."
  );
}

const EXTREMES = 5;

function extremeList(rows: readonly HubFigure[], direction: "highest" | "lowest"): string {
  const sign = direction === "highest" ? -1 : 1;
  const sorted = [...rows].sort(
    (a, b) => sign * (a.moderate - b.moderate) || a.stateName.localeCompare(b.stateName),
  );
  const shown = sorted.slice(0, EXTREMES);
  const last = shown[shown.length - 1]!;
  const tiedBeyond = sorted.slice(EXTREMES).filter((r) => r.moderate === last.moderate).length;
  return joinList(
    shown.map((r, i) => {
      const tie = i === shown.length - 1 && tiedBeyond > 0 ? `, tied with ${tiedBeyond} more` : "";
      return `${proseState(r.stateName)} (${formatCurrency(r.moderate)}${tie})`;
    }),
  );
}

export const categoryExtremesQuestion = (category: CategoryInfo): string =>
  `Which states have the highest and lowest ${isCaseExpense(category.slug) ? "case expenses" : "costs"} for ${proseLabelWithArticle(category)}?`;

export function categoryExtremesAnswer(category: CategoryInfo, rows: readonly HubFigure[]): string {
  return (
    `By median ${estimateWord(category)} at moderate complexity, the highest are ${extremeList(rows, "highest")}. ` +
    `The lowest are ${extremeList(rows, "lowest")}.`
  );
}

export function stateDescription(stateName: string, rows: readonly HubFigure[]): string {
  const { min, max } = tierSpan(rows, "moderate");
  const lead = `Compare legal costs across ${matterTypes(rows.length)} in ${proseState(stateName)}`;
  return fitDescription([
    `${lead}: median estimates from ${formatCurrency(min)} for ${mattersAt(rows, min)} to ${formatCurrency(max)} for ${mattersAt(rows, max)}, with hourly rates.`,
    `${lead}: median estimates from ${formatCurrency(min)} to ${formatCurrency(max)}, with ranges, hourly rates and sources.`,
  ]);
}

export function categoryDescription(category: CategoryInfo, rows: readonly HubFigure[]): string {
  const { min, max } = tierSpan(rows, "moderate");
  const lead = `Compare ${lowerKeepAcronyms(category.displayName)} costs across ${allOrSomeStates(rows)}: median ${estimateWord(category)}s`;
  return fitDescription([
    `${lead} from ${formatCurrency(min)} in ${statesAt(rows, "moderate", min)} to ${formatCurrency(max)} in ${statesAt(rows, "moderate", max)}, with ranges and sources.`,
    `${lead} from ${formatCurrency(min)} to ${formatCurrency(max)}, with ranges and sources.`,
  ]);
}

const MAX_DESCRIPTION = 160;

export function fitDescription(candidates: readonly string[]): string {
  return candidates.find((c) => c.length <= MAX_DESCRIPTION) ?? candidates[candidates.length - 1]!;
}
