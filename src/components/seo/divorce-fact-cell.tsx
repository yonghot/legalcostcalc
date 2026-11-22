import { formatDate } from "@/lib/content-dates";
import type { DivorceFact } from "@/lib/services/divorce-court-facts-service";

export function DivorceFactCell({ fact }: { fact: DivorceFact }) {
  if (fact.status === "not-verified") {
    return <span className="text-sm text-slate-600">Not verified</span>;
  }
  return (
    <div className="space-y-1">
      {fact.status === "set-locally" && (
        <p className="text-xs font-semibold text-slate-700">Set locally</p>
      )}
      <p className="break-words text-sm text-slate-800">&ldquo;{fact.text}&rdquo;</p>
      <p className="break-words text-xs text-slate-600">
        <a
          href={fact.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-teal-700 underline hover:text-teal-800"
        >
          {fact.citation}
        </a>
        . Checked {formatDate(fact.checkedOn, "day")}.
      </p>
    </div>
  );
}
