import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { allCostFamilyKeys, categoryHubDateKeys, costFamilyKey, stateHubDateKeys } from "@/lib/content-dates";
import { getTierFigures } from "@/lib/page-index";
import {
  categoryHubFigures,
  isCaseExpense,
  mattersAt,
  midpointCounts,
  proseState,
  stateHubFigures,
  stateScope,
  statesAt,
} from "@/lib/seo/hub-figures";
import { buildStatisticsAggregate } from "@/lib/seo/statistics";
import type { CategoryInfo, StateInfo } from "@/lib/types";
import { formatCurrency, lowerKeepAcronyms } from "@/lib/utils/format";

export const CHART_SIZE = { width: 1200, height: 630 } as const;

export interface ChartRow {
  label: string;
  from: number;
  to: number;
  marker: number;
  value: string;
}

export interface ChartColumn {
  label: string;
  from: number;
  to: number;
}

export interface Chart {
  file: string;
  title: string;
  subtitle: string;
  /** One sentence with the chart's conclusion and its figures. */
  alt: string;
  /** What the figures are, for the caption. */
  measure: string;
  /** content-dates families that date the chart's page. */
  dateKeys: readonly string[];
  body:
    | { kind: "rows"; rows: ChartRow[]; markerLabel: string }
    | { kind: "columns"; columns: ChartColumn[]; reference: number | null; first: string; last: string };
}

export const chartPath = (chart: Pick<Chart, "file">): string => `/charts/${chart.file}`;

export const chartImage = (chart: Chart) => ({ url: chartPath(chart), ...CHART_SIZE, alt: chart.alt });

const MODERATE = "Median estimate for a moderate-complexity case";

export function stateChart(state: StateInfo): Chart | null {
  const rows = stateHubFigures(state.code);
  if (rows.length === 0) return null;
  const sorted = [...rows].sort((a, b) => b.moderate - a.moderate);
  const max = sorted[0]!.moderate;
  const min = sorted[sorted.length - 1]!.moderate;
  const { above, below } = midpointCounts(rows);
  const [direction, count] = above >= below ? ["above", above] : ["below", below];
  const share = count === rows.length ? `all ${count}` : `${count} of ${rows.length}`;
  return {
    file: `${state.slug}-legal-costs-by-matter-type.png`,
    title: `Legal costs in ${proseState(state.name)} by matter type`,
    subtitle: MODERATE,
    alt:
      `Bar chart: in ${proseState(state.name)} the median estimate runs from ${formatCurrency(min)} for ${mattersAt(rows, min)} ` +
      `to ${formatCurrency(max)} for ${mattersAt(rows, max)}` +
      (count > 0 ? `, and it is ${direction} the midpoint of the state medians for ${share} matter types.` : "."),
    measure: MODERATE,
    dateKeys: stateHubDateKeys(),
    body: {
      kind: "rows",
      markerLabel: "Midpoint of the state medians",
      rows: sorted.map((r) => ({
        label: isCaseExpense(r.categorySlug) ? `${r.matter} (case expenses)` : r.matter,
        from: 0,
        to: r.moderate,
        marker: r.midpoint,
        value: formatCurrency(r.moderate),
      })),
    },
  };
}

export function categoryChart(category: CategoryInfo): Chart | null {
  const rows = categoryHubFigures(category.slug);
  if (rows.length === 0) return null;
  const sorted = [...rows].sort((a, b) => b.moderate - a.moderate || a.stateName.localeCompare(b.stateName));
  const max = sorted[0]!.moderate;
  const min = sorted[sorted.length - 1]!.moderate;
  const measure = isCaseExpense(category.slug) ? "Median case-expense estimate for a moderate-complexity case" : MODERATE;
  const midpoint = rows[0]!.midpoint;
  return {
    file: `${category.slug}-cost-by-state.png`,
    title: `${category.displayName} ${isCaseExpense(category.slug) ? "case expenses" : "cost"} by state`,
    subtitle: `${measure}, ${stateScope(rows)}, high to low`,
    alt:
      `Column chart of ${stateScope(rows)}: the median ${isCaseExpense(category.slug) ? "case-expense " : ""}estimate for a ` +
      `moderate-complexity ${category.proseLabel} runs from ${formatCurrency(min)} in ${statesAt(rows, "moderate", min)} to ` +
      `${formatCurrency(max)} in ${statesAt(rows, "moderate", max)}, with a midpoint of ${formatCurrency(midpoint)}.`,
    measure,
    dateKeys: categoryHubDateKeys(category.slug),
    body: {
      kind: "columns",
      columns: sorted.map((r) => ({ label: r.stateCode, from: 0, to: r.moderate })),
      reference: midpoint,
      first: `Highest: ${statesAt(rows, "moderate", max)}, ${formatCurrency(max)}`,
      last: `Lowest: ${statesAt(rows, "moderate", min)}, ${formatCurrency(min)}`,
    },
  };
}

const TIERS = [
  ["simple", "Simple"],
  ["moderate", "Moderate"],
  ["complex", "Complex"],
] as const;

export function tierChart(state: StateInfo, category: CategoryInfo): Chart | null {
  const tiers = TIERS.map(([tier, label]) => ({ label, figures: getTierFigures(state.code, category.slug, tier) }));
  const known = tiers.flatMap(({ label, figures }) => (figures ? [{ label, ...figures }] : []));
  if (known.length !== TIERS.length) return null;
  const expense = isCaseExpense(category.slug);
  const span = (t: { low: number; high: number; median: number }) =>
    `${formatCurrency(t.low)} to ${formatCurrency(t.high)} (median ${formatCurrency(t.median)})`;
  const [simple, moderate, complex] = known as [(typeof known)[0], (typeof known)[0], (typeof known)[0]];
  return {
    file: `${state.slug}-${category.slug}-cost-by-complexity.png`,
    title: `${category.displayName} ${expense ? "case expenses" : "cost"} in ${proseState(state.name)}`,
    subtitle: "Low-to-high estimate by case complexity",
    alt:
      `Range chart: in ${proseState(state.name)}, ${expense ? "case expenses for " : ""}a simple ${category.proseLabel} ` +
      `${expense ? "are" : "is"} estimated at ${span(simple)}, a moderate one at ${span(moderate)} and a complex one at ${span(complex)}.`,
    measure: `Low-to-high ${expense ? "case-expense " : ""}estimate by case complexity`,
    dateKeys: [costFamilyKey(category.slug)],
    body: {
      kind: "rows",
      markerLabel: "Median estimate",
      rows: known.map((t) => ({
        label: t.label,
        from: t.low,
        to: t.high,
        marker: t.median,
        value: `${formatCurrency(t.low)} – ${formatCurrency(t.high)}, median ${formatCurrency(t.median)}`,
      })),
    },
  };
}

export function matterTypeChart(): Chart {
  const { categoryRows } = buildStatisticsAggregate();
  const top = categoryRows[0]!;
  const bottom = categoryRows[categoryRows.length - 1]!;
  return {
    file: "average-legal-cost-by-matter-type.png",
    title: "Legal costs by matter type, lowest to highest state",
    subtitle: "State medians for a moderate-complexity case",
    alt:
      `Range chart of ${categoryRows.length} matter types: ${lowerKeepAcronyms(top.categoryDisplayName)} has the highest average ` +
      `state median, ${formatCurrency(top.nationalAverage)}, and ${lowerKeepAcronyms(bottom.categoryDisplayName)} the lowest, ` +
      `${formatCurrency(bottom.nationalAverage)}.`,
    measure: "Lowest, average and highest state median for a moderate-complexity case",
    dateKeys: ["page:legal-cost-statistics", ...allCostFamilyKeys()],
    body: {
      kind: "rows",
      markerLabel: "Average of the state medians",
      rows: categoryRows.map((r) => ({
        label: isCaseExpense(r.categorySlug) ? `${r.categoryDisplayName} (case expenses)` : r.categoryDisplayName,
        from: r.lowestState.median,
        to: r.highestState.median,
        marker: r.nationalAverage,
        value: `average ${formatCurrency(r.nationalAverage)}`,
      })),
    },
  };
}

export function divorceTermsChart(): Chart {
  const rows = [...categoryHubFigures("divorce")].sort(
    (a, b) => b.complex - a.complex || a.stateName.localeCompare(b.stateName),
  );
  const values = (tier: "simple" | "complex") => rows.map((r) => r[tier]);
  const span = (tier: "simple" | "complex") =>
    `${formatCurrency(Math.min(...values(tier)))} to ${formatCurrency(Math.max(...values(tier)))}`;
  const note = (row: (typeof rows)[number]) =>
    `${proseState(row.stateName)} ${formatCurrency(row.simple)} to ${formatCurrency(row.complex)}`;
  return {
    file: "uncontested-vs-contested-divorce-cost-by-state.png",
    title: "Uncontested vs. contested divorce cost by state",
    subtitle: "Each bar runs from the uncontested (simple) median to the contested (complex) median",
    alt:
      `Range chart of ${stateScope(rows)}: the median estimate for an uncontested divorce is ${span("simple")} ` +
      `and for a contested one ${span("complex")}, depending on the state.`,
    measure: "Uncontested (simple) and contested (complex) median estimates",
    dateKeys: ["page:divorce-cost-by-state", costFamilyKey("divorce")],
    body: {
      kind: "columns",
      columns: rows.map((r) => ({ label: r.stateCode, from: r.simple, to: r.complex })),
      reference: null,
      first: note(rows[0]!),
      last: note(rows[rows.length - 1]!),
    },
  };
}

let byFile: ReadonlyMap<string, Chart> | null = null;

export function allCharts(): ReadonlyMap<string, Chart> {
  byFile ??= new Map(
    [
      matterTypeChart(),
      divorceTermsChart(),
      ...CATEGORIES.map(categoryChart),
      ...STATES.map(stateChart),
      ...STATES.flatMap((state) => CATEGORIES.map((category) => tierChart(state, category))),
    ].flatMap((chart) => (chart ? [[chart.file, chart] as const] : [])),
  );
  return byFile;
}

export function axisTicks(max: number): number[] {
  const rough = max / 4;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * unit).find((s) => s >= rough)!;
  const ticks = [0];
  while (ticks[ticks.length - 1]! < max) ticks.push(ticks.length * step);
  return ticks;
}
