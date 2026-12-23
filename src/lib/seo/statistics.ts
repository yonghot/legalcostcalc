/**
 * lib/seo/statistics.ts — CODE-04: data/statistic "linkable asset"
 * aggregation for the /legal-cost-statistics page (부속P §4 CODE-04).
 *
 * Aggregates the SAME real dataset the rest of the site uses (the seed
 * costs.json, via lib/page-index.ts) into original, citable statistics: a
 * national headline, per-category highest/lowest states, and cross-entity
 * comparison findings. Every number here traces back to a real costs.json row
 * — this module performs zero independent data entry, only arithmetic
 * (avg/min/max/percent-difference) over real inputs.
 *
 * Pure functions (no JSX, no I/O) so they're unit-testable and reusable by
 * the page, the Dataset JSON-LD, and the /legal-cost-statistics/data.json +
 * data.csv feed routes — one aggregation, four consumers, never four
 * separately-hand-maintained copies of the same numbers.
 */
import { PAGE_INDEX, getNationalAverage, getModerateMedianCost } from "@/lib/page-index";
import { CATEGORIES } from "@/lib/constants/categories";
import { isIndexable } from "@/lib/index-policy";
import { CASE_EXPENSE_MATTERS, figureBasis } from "@/lib/constants/matter-basis";
import { ALL_STATES_AND_DC } from "@/lib/constants/states";
import { formatCurrency } from "@/lib/utils/format";

export interface StatState {
  code: string;
  name: string;
  slug: string;
  /** The state's page for this matter type; null when that page is not one we link. */
  href: string | null;
  median: number;
  /** How many other states record exactly this median. */
  tiedWith: number;
}


export const CLOSING_FEE_NOTE =
  "Real estate closing figures are estimated attorney fees for a closing, not total closing costs.";

export const DC_COUNTED = "Counts of states include the District of Columbia.";

export function stateWithTies(state: Pick<StatState, "name" | "tiedWith">): string {
  return state.tiedWith === 0
    ? state.name
    : `${state.name} (tied with ${state.tiedWith} other ${state.tiedWith === 1 ? "state" : "states"})`;
}

export interface CategoryStatRow {
  categorySlug: string;
  categoryDisplayName: string;
  /** Average of the moderate-complexity state medians over the `stateCount` states below, rounded. */
  nationalAverage: number;
  highestState: StatState;
  lowestState: StatState;
  /** Number of states backing this row — transparency on sample size. */
  stateCount: number;
  /** Percent the highest-cost state runs above the lowest-cost state, rounded. */
  highVsLowPercent: number;
}

export interface StatisticsAggregate {
  /** One row per category, sorted by nationalAverage descending (most expensive matter type first). */
  categoryRows: CategoryStatRow[];
  /** categoryRows without the case-expense matters: the only rows a sentence may put in order of amount. */
  rankedRows: CategoryStatRow[];
  /** The ranked row with the highest average — the headline stat. */
  headline: CategoryStatRow;
  /** 3-5 one-line, pull-quote-ready findings, each traceable to a categoryRow. */
  findings: string[];
  /** Total real data points this aggregate was built from. */
  totalDataPoints: number;
}

/**
 * Builds one CategoryStatRow per legal-matter category over every state with
 * a figure. Returns null for a category without one rather than fabricating a row.
 */
function buildCategoryRow(categorySlug: string, categoryDisplayName: string): CategoryStatRow | null {
  const nationalAverage = getNationalAverage(categorySlug);
  if (nationalAverage === null) return null;

  const withMedian = PAGE_INDEX.filter((p) => p.category.slug === categorySlug).flatMap((p) => {
    const median = getModerateMedianCost(p.state.code, categorySlug);
    return median ? [{ state: p.state, median, href: isIndexable(p.state.code, categorySlug) ? p.path : null }] : [];
  });

  const sorted = [...withMedian].sort((a, b) => b.median - a.median);
  const highest = sorted[0];
  const lowest = sorted[sorted.length - 1];

  const highVsLowPercent =
    lowest.median > 0 ? Math.round(((highest.median - lowest.median) / lowest.median) * 100) : 0;

  return {
    categorySlug,
    categoryDisplayName,
    nationalAverage: Math.round(nationalAverage),
    highestState: {
      code: highest.state.code,
      name: highest.state.name,
      slug: highest.state.slug,
      href: highest.href,
      median: highest.median,
      tiedWith: withMedian.filter((x) => x.median === highest.median).length - 1,
    },
    lowestState: {
      code: lowest.state.code,
      name: lowest.state.name,
      slug: lowest.state.slug,
      href: lowest.href,
      median: lowest.median,
      tiedWith: withMedian.filter((x) => x.median === lowest.median).length - 1,
    },
    stateCount: withMedian.length,
    highVsLowPercent,
  };
}

export function widestSpreadRow(rows: readonly CategoryStatRow[]): CategoryStatRow | undefined {
  return [...rows].sort((a, b) => b.highVsLowPercent - a.highVsLowPercent)[0];
}

const spreadLead = (row: CategoryStatRow): string => {
  const basis = figureBasis(row.categorySlug);
  return basis.isTotal
    ? `${row.categoryDisplayName} costs ${row.highVsLowPercent}% more`
    : `${row.categoryDisplayName} ${basis.nouns} run ${row.highVsLowPercent}% higher`;
};

/**
 * Builds the full statistics aggregate: one row per category, a headline (the
 * category with the highest average), and 3-5 quotable one-line findings
 * derived directly from the category rows. Computed once and reused by the
 * page, Dataset JSON-LD, and the /data.json + /data.csv feed routes so all
 * four surfaces always agree.
 */
export function buildStatisticsAggregate(): StatisticsAggregate {
  const categoryRows = CATEGORIES.map((c) => buildCategoryRow(c.slug, c.displayName)).filter(
    (row): row is CategoryStatRow => row !== null,
  );

  categoryRows.sort((a, b) => b.nationalAverage - a.nationalAverage);

  const rankedRows = categoryRows.filter((row) => !CASE_EXPENSE_MATTERS.has(row.categorySlug));
  const headline = rankedRows[0];
  const ranked = `of the ${rankedRows.length} matter types other than personal injury`;

  const findings: string[] = [];

  if (headline) {
    findings.push(
      `${headline.categoryDisplayName} has the highest average state median ${ranked}: ` +
        `${formatCurrency(headline.nationalAverage)} across ${ALL_STATES_AND_DC}.`,
    );
  }

  const cheapest = rankedRows[rankedRows.length - 1];
  if (cheapest && cheapest.categorySlug !== headline?.categorySlug) {
    findings.push(
      `${cheapest.categoryDisplayName} has the lowest average state median ${ranked}: ` +
        `${formatCurrency(cheapest.nationalAverage)} across ${ALL_STATES_AND_DC}.`,
    );
  }

  // Largest high-vs-low state spread across categories (biggest state-to-state swing).
  const biggestSpread = widestSpreadRow(categoryRows);
  if (biggestSpread) {
    findings.push(
      `${spreadLead(biggestSpread)} in ` +
        `${stateWithTies(biggestSpread.highestState)} than in ${stateWithTies(biggestSpread.lowestState)} — the ` +
        "largest percentage gap between the highest and lowest state of any matter type tracked.",
    );
  }

  // One or two direct cross-entity comparisons (highest-state pull-quotes) for
  // the top 2 categories, matching the CODE-04 "X costs 42% more in cityA than
  // cityB" example format literally.
  for (const row of rankedRows.slice(0, 2)) {
    if (row.highVsLowPercent <= 0) continue;
    findings.push(
      `${spreadLead(row)} in ${stateWithTies(row.highestState)} ` +
        `(${formatCurrency(row.highestState.median)}) than in ${stateWithTies(row.lowestState)} ` +
        `(${formatCurrency(row.lowestState.median)}).`,
    );
  }

  // De-duplicate (defensive — categories could theoretically coincide) and cap 3-5 per spec.
  const uniqueFindings = Array.from(new Set(findings)).slice(0, 5);

  return {
    categoryRows,
    rankedRows,
    headline,
    findings: uniqueFindings,
    totalDataPoints: categoryRows.reduce((sum, r) => sum + r.stateCount, 0),
  };
}
