import { NextResponse } from "next/server";
import { statisticsRows } from "@/lib/seo/statistics";

export const revalidate = 604800; // 7 days, mirrors the page's ISR window

const csvEscape = (value: string): string => (/[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export async function GET() {
  const rows = statisticsRows();
  const header = Object.keys(rows[0]!);
  const csv = [header, ...rows.map((row) => Object.values(row))].map((line) => line.map(csvEscape).join(",")).join("\n") + "\n";

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="legal-cost-statistics.csv"',
      "Cache-Control": "public, max-age=0, s-maxage=604800, stale-while-revalidate=86400",
    },
  });
}
