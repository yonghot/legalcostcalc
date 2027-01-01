import { NextResponse } from "next/server";
import { divorceDownloadRows } from "@/lib/seo/divorce-download";
import { csvHeaders, toCsv } from "@/lib/utils/csv";

export const dynamic = "force-static";
export const revalidate = 604800; // 7 days, mirrors the page's ISR window

export async function GET() {
  return new NextResponse(toCsv(divorceDownloadRows()), { headers: csvHeaders("divorce-cost-by-state.csv") });
}
