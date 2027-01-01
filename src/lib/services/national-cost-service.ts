import { courtFeeRange } from "@/lib/services/divorce-court-facts-service";
import { filingFees } from "@/lib/services/official-facts-service";
import { postedFees } from "@/lib/services/posted-fees-service";
import type { PostedFees, PostedKind } from "@/lib/types/posted-fees";

/** The court's fee and the middle of the flat fees law firms post. */
export interface NationalCost {
  court: number;
  posted: PostedFees;
  total: number;
}

function withCourtFee(kind: PostedKind, court: number): NationalCost {
  const posted = postedFees(kind);
  if (!posted) throw new Error(`posted-fees: too few firms for ${kind}`);
  return { court, posted, total: court + posted.middle };
}

const courtFee = (id: string): number => filingFees("US", "bankruptcy").find((fee) => fee.id === id)!.amount;

export const chapter7Cost = (): NationalCost => withCourtFee("ch7", courtFee("filing-fee-chapter-7"));
export const chapter13Cost = (): NationalCost => withCourtFee("ch13", courtFee("filing-fee-chapter-13"));
export const agreedDivorceCost = (): NationalCost => withCourtFee("divorce-uncontested", courtFeeRange().middle);
