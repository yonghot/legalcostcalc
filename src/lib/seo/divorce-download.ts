import { STATES } from "@/lib/constants/states";
import { getDivorceFacts } from "@/lib/services/divorce-court-facts-service";
import { getFacts } from "@/lib/services/official-facts-service";
import { formatFee } from "@/lib/utils/format";

const fee = (value: Parameters<typeof formatFee>[0] | undefined): string => (value === undefined ? "" : formatFee(value));

/** One line per place, from the same data as /divorce-cost-by-state. */
export function divorceDownloadRows(): Record<string, string>[] {
  return [...STATES]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ code, name }) => {
      const filing = getDivorceFacts(code).filingFee;
      const waiting = getFacts(code, "divorce/waiting-period")[0];
      const read = filing.status === "not-verified" ? null : filing;
      return {
        state: name,
        counties: read?.places?.map((place) => place.name).join("; ") ?? "",
        filing_fee: fee(read?.amount),
        with_minor_children: fee(read?.withChildren),
        filing_together: fee(read?.joint),
        filing_together_with_minor_children: fee(read?.jointWithChildren),
        condition: filing.status === "not-verified" ? (filing.reason ?? "") : `${filing.summary}.${filing.note ? ` ${filing.note}` : ""}`,
        waiting_period: waiting?.lead ?? "",
        fee_source_url: read?.sources.map((source) => source.url).join(" | ") ?? "",
        fee_date_read: read?.checkedOn ?? "",
        waiting_source_url: waiting?.sources.map((source) => source.url).join(" | ") ?? "",
        waiting_date_read: waiting?.checkedOn ?? "",
      };
    });
}
