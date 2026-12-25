import { isSafeUrl } from "@/lib/utils/sanitize";

export interface ResultDisclaimerProps {
  /** Date label such as "Updated October 2026"; omitted when no record exists. */
  dateText?: string | null;
  /** Optional primary-source URL to link ("verify with the official source"). Must be HTTPS. */
  sourceUrl?: string | null;
  /** Optional label for the source link. Defaults to "Primary source". */
  sourceLabel?: string;
  className?: string;
}

/** Stands next to a calculator result, on top of the page's own disclaimers. Safety copy: never env-gated. */
export function ResultDisclaimer({
  dateText,
  sourceUrl,
  sourceLabel = "Primary source",
  className,
}: ResultDisclaimerProps) {
  const safeSourceUrl = sourceUrl && isSafeUrl(sourceUrl) ? sourceUrl : null;

  return (
    <div className={`rounded-md border border-amber-200 bg-amber-50 p-4 ${className ?? ""}`}>
      <p className="max-w-note text-sm text-amber-800">
        This is an estimate for general informational purposes only. It is
        not legal advice. We are not a law firm, and no attorney-client
        relationship is created by using this tool. Figures may be
        outdated or inaccurate for your situation — verify with the
        official source. Costs vary by case and jurisdiction. Consult a
        licensed attorney in your jurisdiction before acting on these
        numbers.
      </p>
      {(dateText || safeSourceUrl) && (
        <p className="mt-2 text-sm text-amber-800">
          {dateText}
          {dateText && safeSourceUrl && ". "}
          {safeSourceUrl && (
            <a href={safeSourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-amber-900">
              {sourceLabel}
            </a>
          )}
        </p>
      )}
    </div>
  );
}
