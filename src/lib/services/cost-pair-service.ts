import { filingFees, getFacts } from "@/lib/services/official-facts-service";
import { getLawyerRate } from "@/lib/services/lawyer-rate-service";
import { postedFees } from "@/lib/services/posted-fees-service";
import type { CostPair } from "@/lib/types/cost-pair";
import type { PostedFees, PostedKind } from "@/lib/types/posted-fees";

const POSTED: Readonly<Record<string, Readonly<Record<string, PostedKind>>>> = {
  bankruptcy: { "filing-fee-chapter-7": "ch7", "filing-fee-chapter-13": "ch13" },
  divorce: { "filing-fee": "divorce-uncontested", "filing-fee-children": "divorce-uncontested-kids" },
};

const postedFor = (category: string): Record<string, PostedFees> =>
  Object.fromEntries(
    Object.entries(POSTED[category] ?? {}).flatMap(([filing, kind]) => {
      const fees = postedFees(kind);
      return fees ? [[filing, fees]] : [];
    }),
  );

export function costPair(category: string, stateCode: string): CostPair {
  const fees = filingFees(stateCode, category);
  const fee = category === "divorce" && fees.length === 0 ? getFacts(stateCode, "divorce/filing-fee")[0] : undefined;
  return { category, stateCode, rate: getLawyerRate(stateCode), fees, feeNote: fee?.summary ?? null, posted: postedFor(category) };
}
