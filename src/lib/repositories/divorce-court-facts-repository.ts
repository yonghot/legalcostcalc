import divorceCourtFacts from "@/data/divorce-court-facts.json";

export type DivorceFactKind = "filingFee" | "residency";

export interface DivorceFactSource {
  citation: string;
  url: string;
}

export type DivorceFact =
  | { status: "not-verified" }
  | {
      status: "verified" | "set-locally";
      summary: string;
      text: string;
      sources: readonly DivorceFactSource[];
      checkedOn: string;
    };

export interface DivorceCourtFacts {
  filingFee: DivorceFact;
  residency: DivorceFact;
}

const ROWS = divorceCourtFacts as unknown as Readonly<Record<string, DivorceCourtFacts>>;

export function findDivorceFactsByState(stateCode: string): DivorceCourtFacts | null {
  return ROWS[stateCode.toUpperCase()] ?? null;
}

export function findAllDivorceFacts(): ReadonlyArray<readonly [string, DivorceCourtFacts]> {
  return Object.entries(ROWS);
}
