import {
  findAllDivorceFacts,
  findDivorceFactsByState,
  type DivorceCourtFacts,
  type DivorceFact,
  type DivorceFactKind,
  type DivorceFactSource,
} from "@/lib/repositories/divorce-court-facts-repository";

export type { DivorceCourtFacts, DivorceFact, DivorceFactKind, DivorceFactSource };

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

export function divorceFactCounts() {
  return {
    filingFee: countDivorceFacts("filingFee"),
    filingFeeStated: countDivorceFacts("filingFee", "verified"),
    filingFeeSetLocally: countDivorceFacts("filingFee", "set-locally"),
    residency: countDivorceFacts("residency"),
  };
}
