import { ChevronDown } from "lucide-react";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { formatDate } from "@/lib/content-dates";
import { FOCUS_RING } from "@/lib/utils/styles";
import type { DivorceFact } from "@/lib/services/divorce-court-facts-service";

const INLINE_QUOTE_LIMIT = 160;

export const FILING_FEE_SCOPE =
  "A filing fee entry covers the charges stated in the source linked with it; charges set out elsewhere, such as service or county fees, are not included unless the entry names them.";

export function DivorceFactCell({ fact }: { fact: DivorceFact }) {
  if (fact.status === "not-verified") {
    return <span className="text-sm text-slate-600">{fact.reason ?? "No official figure here yet"}</span>;
  }
  const quote = (
    <p className="break-words text-sm text-slate-600">&ldquo;{fact.text}&rdquo;</p>
  );
  return (
    <div className="space-y-1">
      {fact.status === "set-locally" && (
        <p className="text-sm font-semibold text-slate-700">Differs by county</p>
      )}
      <p className="break-words text-sm text-slate-900">{fact.summary}</p>
      {fact.note && <p className="break-words text-sm text-slate-900">{fact.note}</p>}
      {fact.text.length <= INLINE_QUOTE_LIMIT ? (
        quote
      ) : (
        <details className="group">
          <summary
            className={`flex min-h-11 cursor-pointer items-center gap-1 rounded-md text-sm font-medium text-teal-700 underline hover:text-teal-800 lg:min-h-8 ${FOCUS_RING}`}
          >
            Read the quoted text
            <ChevronDown className="h-3.5 w-3.5 flex-shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          {quote}
        </details>
      )}
      <p className="break-words text-sm text-slate-600">
        <FactSourceLinks sources={fact.sources} />. Checked {formatDate(fact.checkedOn, "day")}.
      </p>
    </div>
  );
}
