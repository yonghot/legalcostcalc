import { formatCurrency, joinList } from "@/lib/utils/format";

export interface SettlementEstimatorInput {
  /** Gross settlement amount in USD (must be > 0) */
  grossSettlement: number;
  /** Attorney contingency percentage (must be > 0 and <= 100) */
  contingencyPct: number;
  /** Total case costs advanced by attorney in USD (must be >= 0) */
  caseCosts: number;
  /** Medical bills or liens repaid out of the settlement in USD (must be >= 0) */
  medicalBills?: number;
}

export interface SettlementEstimatorResult {
  /** Estimated net amount the client receives, in USD (>= 0) */
  estimatedNetUSD: number;
  /** Amount going to attorney fees */
  attorneyFeeUSD: number;
  /** Total case costs deducted */
  caseCostsUSD: number;
  /** Effective net percentage of gross received by client */
  netPct: number;
}

export type SettlementEstimatorError =
  | "INVALID_GROSS"
  | "INVALID_CONTINGENCY_PCT"
  | "INVALID_CASE_COSTS"
  | "INVALID_MEDICAL_BILLS"
  | "COSTS_EXCEED_NET";

export type SettlementEstimatorOutput =
  | { ok: true; result: SettlementEstimatorResult }
  | { ok: false; error: SettlementEstimatorError; message: string };

/**
 * Compute estimated client net from a gross personal-injury settlement.
 *
 * net = max(0, gross * (1 - contingencyPct / 100) - caseCosts - medicalBills)
 *
 * When the deductions exceed the settlement the net is clamped to 0 and
 * `error: "COSTS_EXCEED_NET"` is returned so the UI can say by how much.
 */
export function estimateSettlementNet(
  input: SettlementEstimatorInput,
): SettlementEstimatorOutput {
  const { grossSettlement, contingencyPct, caseCosts, medicalBills = 0 } = input;

  // ── Input validation ───────────────────────────────────────────────────────
  if (
    typeof grossSettlement !== "number" ||
    !isFinite(grossSettlement) ||
    isNaN(grossSettlement) ||
    grossSettlement <= 0
  ) {
    return {
      ok: false,
      error: "INVALID_GROSS",
      message: "Gross settlement must be a positive number.",
    };
  }

  if (
    typeof contingencyPct !== "number" ||
    !isFinite(contingencyPct) ||
    isNaN(contingencyPct) ||
    contingencyPct <= 0 ||
    contingencyPct >= 100
  ) {
    return {
      ok: false,
      error: "INVALID_CONTINGENCY_PCT",
      message: "Contingency percentage must be between 0 and 100 (exclusive).",
    };
  }

  if (
    typeof caseCosts !== "number" ||
    !isFinite(caseCosts) ||
    isNaN(caseCosts) ||
    caseCosts < 0
  ) {
    return {
      ok: false,
      error: "INVALID_CASE_COSTS",
      message: "Case costs must be zero or a positive number.",
    };
  }

  if (!Number.isFinite(medicalBills) || medicalBills < 0) {
    return {
      ok: false,
      error: "INVALID_MEDICAL_BILLS",
      message: "Medical bills or liens must be zero or a positive number.",
    };
  }

  // ── Computation ────────────────────────────────────────────────────────────
  const attorneyFeeUSD = grossSettlement * (contingencyPct / 100);
  const rawNet = grossSettlement - attorneyFeeUSD - caseCosts - medicalBills;

  if (Math.round(rawNet) < 0) {
    const taken = joinList(["fee", ...(caseCosts > 0 ? ["case costs"] : []), ...(medicalBills > 0 ? ["medical bills or liens"] : [])]);
    return {
      ok: false,
      error: "COSTS_EXCEED_NET",
      message:
        `The ${taken} come to ${formatCurrency(grossSettlement - rawNet)}, which is ${formatCurrency(-rawNet)} more than the settlement. ` +
        "The amount left for the client is $0.",
    };
  }

  return {
    ok: true,
    result: {
      estimatedNetUSD: Math.max(0, rawNet),
      attorneyFeeUSD,
      caseCostsUSD: caseCosts,
      netPct: (Math.max(0, rawNet) / grossSettlement) * 100,
    },
  };
}

/** The same amounts where the agreement takes the fee after case costs; null where that changes nothing. */
export function netAfterCostsFirst(input: SettlementEstimatorInput): { feeUSD: number; netUSD: number } | null {
  const { grossSettlement, contingencyPct, caseCosts, medicalBills = 0 } = input;
  if (!estimateSettlementNet(input).ok || caseCosts <= 0 || caseCosts >= grossSettlement) return null;
  const feeUSD = (grossSettlement - caseCosts) * (contingencyPct / 100);
  const netUSD = grossSettlement - caseCosts - feeUSD - medicalBills;
  return netUSD < 0 ? null : { feeUSD, netUSD };
}

/** Reads a typed amount: "10,000", "$10,000.50", "33.33%". Blank text gives `blank`; text that is not one clear number gives NaN. */
export function readTypedNumber(text: string, blank = NaN): number {
  const cleaned = text.replace(/[\s$%]/g, "");
  if (cleaned === "") return blank;
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d*)?$/.test(cleaned) || !/\d/.test(cleaned)) return NaN;
  return Number(cleaned.replace(/,/g, ""));
}
