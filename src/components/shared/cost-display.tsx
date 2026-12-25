import { memo } from "react";
import { formatCurrency } from "@/lib/utils/format";
import { CostRange } from "@/lib/types";

interface CostDisplayProps {
  costRange: CostRange;
  label?: string;
}

function Amount({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <span className="inline-flex flex-col items-center">
      <span className={`tabular-nums ${className}`}>{formatCurrency(value)}</span>{" "}
      <span className="text-xs text-slate-500">{label}</span>
    </span>
  );
}

export const CostDisplay = memo(function CostDisplay({ costRange, label }: CostDisplayProps) {
  return (
    <div className="text-center">
      {label && (
        <p className="mb-2 text-sm font-medium text-slate-500">{label}</p>
      )}
      <div className="-mx-4 flex flex-wrap items-baseline justify-center gap-x-1">
        <Amount label="Low" value={costRange.low} className="text-sm text-slate-500 min-[360px]:text-lg" />{" "}
        <span className="text-slate-500">–</span>{" "}
        <Amount label="Median" value={costRange.median} className="text-2xl font-bold text-teal-600 min-[360px]:text-3xl" />{" "}
        <span className="text-slate-500">–</span>{" "}
        <Amount label="High" value={costRange.high} className="text-sm text-slate-500 min-[360px]:text-lg" />
      </div>
    </div>
  );
});
