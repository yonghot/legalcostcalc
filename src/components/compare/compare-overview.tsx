import Link from "next/link";
import { ChartFigure } from "@/components/seo/chart-figure";
import { MethodNote } from "@/components/seo/method-note";
import { SourceList } from "@/components/seo/source-list";
import { UpdatedBadge } from "@/components/shared/updated-badge";
import { figureBasis } from "@/lib/constants/matter-basis";
import { ALL_STATES_AND_DC } from "@/lib/constants/states";
import { DC_COUNTED, buildStatisticsAggregate, stateWithTies, widestSpreadRow } from "@/lib/seo/statistics";
import { getFamilyDate } from "@/lib/content-dates";
import { matterTypeChart } from "@/lib/seo/charts";
import { allHubFigures, hubSources } from "@/lib/seo/hub-figures";
import { formatCurrency, lowerKeepAcronyms } from "@/lib/utils/format";
import { FOCUS_RING } from "@/lib/utils/styles";

const linkClass = `font-medium text-teal-700 underline hover:text-teal-800 ${FOCUS_RING} rounded-sm`;

export function CompareOverview() {
  const { categoryRows } = buildStatisticsAggregate();
  const widest = widestSpreadRow(categoryRows);
  if (!widest) return null;

  const matter = widest.categoryDisplayName;
  const basis = figureBasis(widest.categorySlug);
  const gap = widest.highestState.median - widest.lowestState.median;

  return (
    <section aria-labelledby="compare-overview-heading" data-visit-section="overview" className="mt-16 text-base [&_p]:max-w-read [&_ul]:max-w-read">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="compare-overview-heading" className="text-2xl font-bold text-slate-900">
          How far apart state estimates sit
        </h2>
        <UpdatedBadge record={getFamilyDate("page:compare")} style="day" />
      </div>
      <p className="mt-3 text-slate-700">
        The tool above sets two states side by side for one matter type, or two matter types within one
        state, at the simple, moderate, and complex levels. This overview shows how wide the gaps between
        states run in the estimates behind it, using each state&apos;s moderate-complexity median.
      </p>

      <h3 className="mt-8 text-lg font-semibold text-slate-900">
        {`Example: ${matter}${basis.tag} in ${widest.highestState.name} and ${widest.lowestState.name}`}
      </h3>
      <p className="mt-2 text-slate-700">
        {matter} has the largest percentage gap between its highest and lowest state of the{" "}
        {categoryRows.length} matter types. The median {basis.estimate} is{" "}
        <span className="tabular-nums font-semibold">{formatCurrency(widest.highestState.median)}</span> in{" "}
        {stateWithTies(widest.highestState)} and{" "}
        <span className="tabular-nums font-semibold">{formatCurrency(widest.lowestState.median)}</span> in{" "}
        {stateWithTies(widest.lowestState)}, a difference of {formatCurrency(gap)}, or {widest.highVsLowPercent}% more
        in {widest.highestState.name} than in {widest.lowestState.name}. The average of the state medians for{" "}
        {`${lowerKeepAcronyms(matter)} ${basis.nouns}`} is {formatCurrency(widest.nationalAverage)}, taken over{" "}
        {ALL_STATES_AND_DC}.
      </p>

      <h3 className="mt-8 text-lg font-semibold text-slate-900">Highest and lowest state by matter type</h3>
      <ChartFigure chart={matterTypeChart()} pageRecord={getFamilyDate("page:compare")} className="mt-3 max-w-4xl" />
      <ul className="mt-3 space-y-2 text-slate-700">
        {categoryRows.map((row) => (
          <li key={row.categorySlug}>
            <Link href={`/category/${row.categorySlug}`} className={linkClass}>
              {row.categoryDisplayName}
            </Link>
            {figureBasis(row.categorySlug).tag}: {stateWithTies(row.highestState)}{" "}
            {formatCurrency(row.highestState.median)}, {stateWithTies(row.lowestState)}{" "}
            {formatCurrency(row.lowestState.median)}.
          </li>
        ))}
      </ul>

      <h3 className="mt-8 text-lg font-semibold text-slate-900">How to read these figures</h3>
      <p className="mt-2 text-slate-700">
        Each figure is the median estimate for a state at moderate complexity, shown as one number so states
        can be lined up. Every matter type covers {ALL_STATES_AND_DC}. {DC_COUNTED}
      </p>
      <MethodNote scope="each state" ranges={false} className="mt-3 text-slate-700" />
      <p className="mt-3 text-slate-700">
        A gap between two states describes the estimates only. It does not predict what a particular
        attorney would charge, which depends on the matter, its complexity, and the terms of the
        engagement. The full table with averages is on{" "}
        <Link href="/legal-cost-statistics" className={linkClass}>
          Legal Cost Statistics
        </Link>
        , and how fees are billed is explained in{" "}
        <Link href="/how-legal-fees-work" className={linkClass}>
          how legal fees work
        </Link>
        .
      </p>

      <h3 className="mt-8 text-lg font-semibold text-slate-900">Sources</h3>
      <SourceList groups={hubSources(allHubFigures())} />
    </section>
  );
}
