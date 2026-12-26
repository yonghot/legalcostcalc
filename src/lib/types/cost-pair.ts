import type { FilingFee } from "@/lib/services/official-facts-service";

/** What the calculator needs to know about one matter in one state. */
export interface CostPair {
  category: string;
  stateCode: string;
  /** The state's average hourly lawyer rate. */
  rate: number | null;
  /** Government fees that can be added to a total; more than one: the visitor says which filing it is. */
  fees: readonly FilingFee[];
  /** The filing fee in words where it is not one plain amount. */
  feeNote: string | null;
}
