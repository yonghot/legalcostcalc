import { filingFees, getFacts } from "@/lib/services/official-facts-service";
import { getLawyerRate } from "@/lib/services/lawyer-rate-service";
import type { CostPair } from "@/lib/types/cost-pair";
import { datedAmount } from "@/lib/utils/dated-amount";

export function costPair(category: string, stateCode: string): CostPair {
  const fees = filingFees(stateCode, category);
  const fee = category === "divorce" && fees.length === 0 ? getFacts(stateCode, "divorce/filing-fee")[0] : undefined;
  return { category, stateCode, rate: getLawyerRate(stateCode), fees, feeNote: fee ? (datedAmount(fee) ?? fee.summary) : null };
}
