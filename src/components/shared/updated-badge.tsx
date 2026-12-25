import { dateLabel, type FamilyDate } from "@/lib/content-dates";

interface UpdatedBadgeProps {
  /** The page family's record in content-dates; renders nothing when absent. */
  record: FamilyDate | undefined;
  style?: "month" | "day";
  className?: string;
}

export function UpdatedBadge({ record, style, className }: UpdatedBadgeProps) {
  if (!record) return null;

  return <span className={`inline-block text-sm text-slate-600 ${className ?? ""}`}>{dateLabel(record, style)}</span>;
}
