import {
  findAllDivorceFacts,
  findDivorceFactsByState,
  type DivorceCourtFacts,
  type DivorceFact,
  type DivorceFactKind,
  type DivorceFactSource,
  type FeePlace,
  type FeeValue,
} from "@/lib/repositories/divorce-court-facts-repository";
import { formatFee } from "@/lib/utils/format";

export type { DivorceCourtFacts, DivorceFact, DivorceFactKind, DivorceFactSource, FeePlace, FeeValue };

const NOT_VERIFIED: DivorceCourtFacts = {
  filingFee: { status: "not-verified" },
  residency: { status: "not-verified" },
};

export const isPublishedFact = (fact: DivorceFact): boolean => fact.status !== "not-verified";

export function getDivorceFacts(stateCode: string): DivorceCourtFacts {
  return findDivorceFactsByState(stateCode) ?? NOT_VERIFIED;
}

export function hasPublishedDivorceFact(stateCode: string): boolean {
  const facts = getDivorceFacts(stateCode);
  return isPublishedFact(facts.filingFee) || isPublishedFact(facts.residency);
}

export function countDivorceFacts(kind: DivorceFactKind, status?: "verified" | "set-locally"): number {
  return findAllDivorceFacts().filter(([, facts]) =>
    status ? facts[kind].status === status : isPublishedFact(facts[kind]),
  ).length;
}

/** A statewide fee with its one condition, short enough for a line; null where there is none. */
export function statewideFee(stateCode: string): string | null {
  const fee = getDivorceFacts(stateCode).filingFee;
  if (fee.status !== "verified" || fee.amount === undefined) return null;
  if (fee.short) return fee.short;
  const withChildren = fee.withChildren === undefined ? "" : `, or ${formatFee(fee.withChildren)} with minor children`;
  return `${formatFee(fee.amount)}${withChildren}`;
}

/** The first sentences of a state's divorce page: what is paid to file, or who sets it and who can tell it. */
export function filingFeeSentences(stateCode: string): string[] {
  const fee = getDivorceFacts(stateCode).filingFee;
  if (fee.status === "not-verified") return fee.reason ? [fee.reason] : [];
  return [`Court filing fee: ${fee.summary}.`, ...(fee.note ? [fee.note] : [])];
}

export interface FeeExtreme {
  stateCode: string;
  amount: number;
}

/** How many places have one fee, with the lowest and highest of those, and how many differ by county or have none. */
export function divorceFeeSpread() {
  const rows = findAllDivorceFacts();
  const single = rows
    .flatMap(([stateCode, { filingFee }]) =>
      filingFee.status === "verified" && typeof filingFee.amount === "number" ? [{ stateCode, amount: filingFee.amount }] : [],
    )
    .sort((a, b) => a.amount - b.amount);
  const byCounty = rows.filter(([, facts]) => facts.filingFee.status === "set-locally").length;
  // One spouse filing: joint figures are left out.
  const countyHigh = rows
    .flatMap(([stateCode, { filingFee }]) =>
      filingFee.status === "set-locally"
        ? [filingFee.amount ?? [], filingFee.withChildren ?? []].flat().map((amount) => ({ stateCode, amount }))
        : [],
    )
    .sort((a, b) => a.amount - b.amount)
    .at(-1) as FeeExtreme;
  return {
    places: rows.length,
    oneAmount: single.length,
    low: single[0] as FeeExtreme,
    high: single[single.length - 1] as FeeExtreme,
    byCounty,
    countyHigh,
    none: rows.length - single.length - byCounty,
  };
}

export function divorceFactCounts() {
  return {
    filingFee: countDivorceFacts("filingFee"),
    filingFeeStated: countDivorceFacts("filingFee", "verified"),
    filingFeeSetLocally: countDivorceFacts("filingFee", "set-locally"),
    residency: countDivorceFacts("residency"),
  };
}
