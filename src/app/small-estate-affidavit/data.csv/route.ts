import { NextResponse } from "next/server";
import { STATE_MAP } from "@/lib/constants/states";
import { SMALL_ESTATES } from "@/lib/services/small-estate-service";
import { csvHeaders, toCsv } from "@/lib/utils/csv";

export const dynamic = "force-static";
export const revalidate = 604800; // 7 days, mirrors the page's ISR window

const KIND = { holder: "no court", filed: "filed with a court or clerk", court: "short court case" } as const;
const WILL = { either: "yes", none: "no", ask: "not confirmed", unnamed: "not named in the law" } as const;

export async function GET() {
  const rows = SMALL_ESTATES.map((rule) => ({
    state: STATE_MAP.get(rule.state)!.name,
    route: rule.route,
    limit: rule.limitText,
    what_counts: rule.counts ?? "",
    wait_days: rule.wait === null ? "" : String(rule.wait),
    wait: rule.waitText,
    house_or_land: rule.houseShort,
    house_or_land_note: rule.houseText ?? "",
    with_a_will: WILL[rule.will],
    will_note: rule.willText ?? "",
    conditions: rule.also ?? "",
    court: rule.kind ? KIND[rule.kind] : "not confirmed",
    where_it_goes: rule.goes ?? "not confirmed",
    court_fee: rule.fee ?? "not confirmed",
    official_form: rule.form?.url ?? "",
    other_ways: rule.other.map(({ text }) => text).join(" "),
    source_urls: rule.sources.map((source) => source.url).join(" "),
    date_read: rule.checkedOn,
  }));
  return new NextResponse(toCsv(rows), { headers: csvHeaders("small-estate-affidavit-by-state.csv") });
}
