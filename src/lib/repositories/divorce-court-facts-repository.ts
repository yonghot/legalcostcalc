import divorceCourtFacts from "@/data/divorce-court-facts.json";

export type DivorceFactKind = "filingFee" | "residency";

export interface DivorceFactSource {
  citation: string;
  url: string;
}

export type FeeValue = number | readonly [number, number];

export interface FeePlace {
  name: string;
  amount: FeeValue;
  withChildren?: number;
  joint?: number;
  note?: string;
  url: string;
}

export type DivorceFact =
  | { status: "not-verified"; reason?: string }
  | {
      /** For a filing fee: "set-locally" means it differs by county and `places` lists the counties read. */
      status: "verified" | "set-locally";
      summary: string;
      text: string;
      sources: readonly DivorceFactSource[];
      checkedOn: string;
      amount?: FeeValue;
      withChildren?: FeeValue;
      joint?: FeeValue;
      jointWithChildren?: FeeValue;
      short?: string;
      note?: string;
      places?: readonly FeePlace[];
      sums?: readonly { total: number; parts: readonly number[] }[];
      from?: string;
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
