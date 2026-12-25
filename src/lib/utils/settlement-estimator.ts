/**
 * Settlement Net Estimator — pure utility (no side-effects, no I/O).
 *
 * Formula: net = gross * (1 - contingencyPct / 100) - caseCosts - medicalBills, clamped to >= 0
 *
 * Contingency-fee source: AllLaw, "Lawyers' Fees in Your Personal Injury Case"
 *   https://www.alllaw.com/articles/nolo/personal-injury/lawyers-fees.html
 *   (33%-40% in most cases, one-third in the majority of them, 25% possible when a claim settles by negotiation alone)
 *
 * INFORMATIONAL ONLY — NOT legal advice. Actual fees and costs are set by the
 * attorney agreement signed by the client.
 */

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
        "The estimated amount left for the client is $0.",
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

/** The same amounts at two other common percentages: of 25%, one-third and 40%, the ones that were not entered. */
export function netAtOtherFees(input: SettlementEstimatorInput): { pct: number; netUSD: number }[] {
  const others = [25, DEFAULT_CONTINGENCY_PCT, 40].filter((pct) => pct !== input.contingencyPct);
  return (others.length > 2 ? [25, 40] : others).map((pct) => {
    const output = estimateSettlementNet({ ...input, contingencyPct: pct });
    return { pct, netUSD: output.ok ? output.result.estimatedNetUSD : 0 };
  });
}

/** Reads a typed amount: "10,000", "$10,000.50", "33.33%". Blank text gives `blank`; text that is not one clear number gives NaN. */
export function readTypedNumber(text: string, blank = NaN): number {
  const cleaned = text.replace(/[\s$%]/g, "");
  if (cleaned === "") return blank;
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d*)?$/.test(cleaned) || !/\d/.test(cleaned)) return NaN;
  return Number(cleaned.replace(/,/g, ""));
}

/** Default contingency percentage: one-third, the share AllLaw reports for the majority of cases. */
export const DEFAULT_CONTINGENCY_PCT = 33.33;
