import { NextResponse } from "next/server";
import { buildStatistics, statisticsRows } from "@/lib/seo/statistics";
import { getFamilyDate } from "@/lib/content-dates";
import { DATA_LICENSE } from "@/lib/constants/data-license";

export const revalidate = 604800; // 7 days, mirrors the page's ISR window

export async function GET() {
  return NextResponse.json(
    {
      dateUpdated: getFamilyDate("page:legal-cost-statistics")?.date ?? null,
      source: "https://legalcostcalc.co/legal-cost-statistics",
      license: DATA_LICENSE.url,
      definition:
        "Each row is one figure of one state (or the District of Columbia) as read from a court, law or agency page, with that page and the day it was read. A state without a row for a figure has not been read yet.",
      figures: buildStatistics().map(({ id, label, what, states, notRead }) => ({
        id,
        label,
        what,
        statesRead: states.length,
        statesNotRead: notRead,
      })),
      rows: statisticsRows(),
    },
    { headers: { "Cache-Control": "public, max-age=0, s-maxage=604800, stale-while-revalidate=86400" } },
  );
}
