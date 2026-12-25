import { getReviewerConfig } from "@/lib/reviewer";
import { PUBLISHER } from "@/lib/constants/publisher";
import { formatDate, type DateBasis } from "@/lib/content-dates";
import { TEXT_LINK } from "@/lib/utils/styles";

interface AuthorBylineProps {
  /** ISO date from the page family's content-dates record; null omits the date line. */
  lastUpdated: string | null;
  /** Basis of that record; a source re-check reads "Sources checked", anything else "Last updated". */
  basis?: DateBasis;
  className?: string;
}

/** Never claim a review, a reviewer or a team that does not exist: without NEXT_PUBLIC_REVIEWER_NAME the line says nobody reviewed the page. */
export function AuthorByline({ lastUpdated, basis, className }: AuthorBylineProps) {
  const updatedLabel = lastUpdated ? formatDate(lastUpdated) : null;
  const reviewer = getReviewerConfig();

  return (
    <div className={`flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-slate-600 ${className ?? ""}`}>
      <span>
        Published by{" "}
        <a href={PUBLISHER.url} rel="noopener" className={TEXT_LINK}>
          {PUBLISHER.name}
        </a>
      </span>{" "}
      {reviewer ? (
        <span>
          Reviewed by{" "}
          <span>
            {reviewer.name}
            {reviewer.credentials ? `, ${reviewer.credentials}` : ""}
          </span>
        </span>
      ) : (
        <span>Not reviewed by a licensed attorney.</span>
      )}{" "}
      {updatedLabel && (
        <span>
          {basis === "sources-rechecked" ? "Sources checked" : "Last updated"}: {updatedLabel}
        </span>
      )}
    </div>
  );
}
