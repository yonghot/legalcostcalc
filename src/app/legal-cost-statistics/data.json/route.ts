import { NextResponse } from "next/server";
import { figureBasis } from "@/lib/constants/matter-basis";
import { ALL_STATES_AND_DC } from "@/lib/constants/states";
import { CLOSING_FEE_NOTE, DC_COUNTED, buildStatisticsAggregate } from "@/lib/seo/statistics";
import { CASE_EXPENSE_NOTE } from "@/lib/seo/hub-figures";
import { getFamilyDate } from "@/lib/content-dates";

/**
 * CODE-04 — /legal-cost-statistics/data.json: the same real aggregation
 * rendered on the statistics page, exposed as a static machine-readable
 * feed (no fabrication, no independent computation — same
 * buildStatisticsAggregate() call as the page and the Dataset JSON-LD).
 */
export const revalidate = 604800; // 7 days, mirrors the page's ISR window

export async function GET() {
  const aggregate = buildStatisticsAggregate();

  const body = {
    dateUpdated: getFamilyDate("page:legal-cost-statistics")?.date ?? null,
    source: "https://legalcostcalc.co/legal-cost-statistics",
    averageDefinition:
      `${DC_COUNTED} ` +
      `nationalAverageMedianCost is the mean of the moderate-complexity median cost across the stateCount states of that category, which is ${ALL_STATES_AND_DC}. ` +
      `figuresCover says what the dollar figures of a category are. ${CASE_EXPENSE_NOTE} ${CLOSING_FEE_NOTE}`,
    totalDataPoints: aggregate.totalDataPoints,
    findings: aggregate.findings,
    categories: aggregate.categoryRows.map((row) => ({
      category: row.categorySlug,
      displayName: row.categoryDisplayName,
      figuresCover: figureBasis(row.categorySlug).covers,
      nationalAverageMedianCost: row.nationalAverage,
      stateCount: row.stateCount,
      highestCostState: {
        code: row.highestState.code,
        name: row.highestState.name,
        medianCost: row.highestState.median,
        otherStatesAtSameMedian: row.highestState.tiedWith,
      },
      lowestCostState: {
        code: row.lowestState.code,
        name: row.lowestState.name,
        medianCost: row.lowestState.median,
        otherStatesAtSameMedian: row.lowestState.tiedWith,
      },
      highVsLowPercent: row.highVsLowPercent,
    })),
  };

  return NextResponse.json(body, {
    headers: {
      "Cache-Control": "public, max-age=0, s-maxage=604800, stale-while-revalidate=86400",
    },
  });
}
