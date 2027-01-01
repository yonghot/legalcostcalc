import { NextResponse } from "next/server";
import { INCOME_LINE_STEP, INCOME_LINES_FROM, INCOME_LINES_READ_ON, INCOME_LINES_SOURCE, incomeLine } from "@/lib/constants/chapter7-income";
import { STATES } from "@/lib/constants/states";
import { csvHeaders, toCsv } from "@/lib/utils/csv";

export const dynamic = "force-static";
export const revalidate = 604800; // 7 days, mirrors the page's ISR window

export async function GET() {
  const rows = [...STATES]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ code, name }) => ({
      state: name,
      one_person: String(incomeLine(code, 1)),
      two_people: String(incomeLine(code, 2)),
      three_people: String(incomeLine(code, 3)),
      four_people: String(incomeLine(code, 4)),
      each_person_more: String(INCOME_LINE_STEP),
      cases_filed_from: INCOME_LINES_FROM,
      source_url: INCOME_LINES_SOURCE.url,
      date_read: INCOME_LINES_READ_ON,
    }));
  return new NextResponse(toCsv(rows), { headers: csvHeaders("chapter-7-income-limits.csv") });
}
