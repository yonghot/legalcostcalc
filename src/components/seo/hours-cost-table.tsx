import { FeeSchedule } from "@/components/shared/fee-schedule";
import { formatCurrency } from "@/lib/utils/format";
import { HOUR_STEPS, timeCost } from "@/lib/utils/time-cost";

interface HoursCostTableProps {
  rate: number;
  caption: string;
  showCaption?: boolean;
  className?: string;
}

/** The same rate at round numbers of hours: what-if steps, not estimates of a case. */
export function HoursCostTable({ rate, caption, showCaption, className }: HoursCostTableProps) {
  return (
    <FeeSchedule
      caption={caption}
      showCaption={showCaption}
      rows={HOUR_STEPS.map((hours) => ({ name: `${hours} hours`, amount: formatCurrency(timeCost(hours, rate).total) }))}
      className={className}
    />
  );
}
