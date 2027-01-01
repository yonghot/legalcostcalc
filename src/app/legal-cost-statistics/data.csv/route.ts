import { NextResponse } from "next/server";
import { statisticsRows } from "@/lib/seo/statistics";
import { csvHeaders, toCsv } from "@/lib/utils/csv";

export const revalidate = 604800; // 7 days, mirrors the page's ISR window

export async function GET() {
  return new NextResponse(toCsv(statisticsRows()), { headers: csvHeaders("legal-cost-statistics.csv") });
}
