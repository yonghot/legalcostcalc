import type { ReactNode } from "react";
import { UpdatedBadge } from "@/components/shared/updated-badge";
import type { FamilyDate } from "@/lib/content-dates";

export interface PageMetaProps {
  updated?: FamilyDate;
  style?: "month" | "day";
  byline?: ReactNode;
  className?: string;
}

/** The quiet line "Updated ..." with the byline. */
export function PageMeta({ updated, style, byline, className }: PageMetaProps) {
  if (!updated && !byline) return null;
  return (
    <div className={`flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-slate-600 ${className ?? ""}`}>
      <UpdatedBadge record={updated} style={style} />{" "}
      {byline}
    </div>
  );
}
