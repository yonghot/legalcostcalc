import { isSafeUrl } from "@/lib/utils/sanitize";
import { TEXT_LINK } from "@/lib/utils/styles";

export interface ResultDisclaimerProps {
  /** Date label such as "Updated October 2026"; omitted when no record exists. */
  dateText?: string | null;
  /** Optional primary-source URL to link ("verify with the official source"). Must be HTTPS. */
  sourceUrl?: string | null;
  /** Optional label for the source link. Defaults to "Primary source". */
  sourceLabel?: string;
  /** Plain small text without the box, where it stands among other notices. */
  quiet?: boolean;
  className?: string;
}

/** Stands next to a calculator result, on top of the page's own disclaimers. Safety copy: never env-gated. */
export function ResultDisclaimer({
  dateText,
  sourceUrl,
  sourceLabel = "Primary source",
  quiet = false,
  className,
}: ResultDisclaimerProps) {
  const safeSourceUrl = sourceUrl && isSafeUrl(sourceUrl) ? sourceUrl : null;

  return (
    <div className={`${quiet ? "text-slate-600" : "rounded-md border border-amber-200 bg-amber-50 p-4 text-amber-800"} ${className ?? ""}`}>
      <p className={`text-sm ${quiet ? "" : "max-w-note"}`}>
        This is an estimate for general informational purposes only. It is
        not legal advice. We are not a law firm, and no attorney-client
        relationship is created by using this tool. Figures may be
        outdated or inaccurate for your situation — verify with the
        official source. Costs vary by case and jurisdiction. Consult a
        licensed attorney in your jurisdiction before acting on these
        numbers.
      </p>
      {(dateText || safeSourceUrl) && (
        <p className="mt-2 text-sm">
          {dateText}
          {dateText && safeSourceUrl && ". "}
          {safeSourceUrl && (
            <a href={safeSourceUrl} target="_blank" rel="noopener noreferrer" className={quiet ? TEXT_LINK : "underline hover:text-amber-900"}>
              {sourceLabel}
            </a>
          )}
        </p>
      )}
    </div>
  );
}
