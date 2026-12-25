import { CASE_WORDS, TIER_NAMES } from "@/lib/constants/case-words";
import type { LegalCostData } from "@/lib/types";
import { formatCurrency } from "@/lib/utils/format";

const ORDER: Record<string, number> = { simple: 0, moderate: 1, complex: 2 };

/** The three cases of a matter and state as schedule rows: the described case, its median, and the rest of its row. */
export function caseRows(costs: readonly LegalCostData[]): { name: string; amount: string; detail: string }[] {
  return [...costs]
    .sort((a, b) => ORDER[a.complexity]! - ORDER[b.complexity]!)
    .map((cost) => ({
      name: CASE_WORDS[cost.category]?.[cost.complexity].title ?? TIER_NAMES[cost.complexity],
      amount: formatCurrency(cost.costRange.median),
      detail: `${[
        TIER_NAMES[cost.complexity],
        `Range ${formatCurrency(cost.costRange.low)} to ${formatCurrency(cost.costRange.high)}`,
        cost.hourlyRate.median > 0 &&
          `Attorney rate: ${formatCurrency(cost.hourlyRate.low)} to ${formatCurrency(cost.hourlyRate.high)}/hr`,
        cost.typicalDuration && `Typical duration: ${cost.typicalDuration}`,
        cost.sources.length < 2 && "Estimated range (single source)",
      ]
        .filter(Boolean)
        .join(". ")}.`,
    }));
}
