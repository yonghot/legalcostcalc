export const FAMILY_SIZES = [1, 2, 3, 4, 5, 6, 7, 8] as const;

/** 150% of the 2026 HHS poverty guidelines on a monthly basis, as the federal courts print it. */
const LINES = {
  other: { place: "48 states and D.C.", first: 1995, step: 710 },
  AK: { place: "Alaska", first: 2493.75, step: 887.5 },
  HI: { place: "Hawaii", first: 2295, step: 816.25 },
} as const;

const lineFor = (stateCode: string) => (stateCode === "AK" || stateCode === "HI" ? LINES[stateCode] : LINES.other);

export const waiverIncomePlace = (stateCode: string): string => lineFor(stateCode).place;
export const waiverIncomeStep = (stateCode: string): number => lineFor(stateCode).step;
export const waiverIncomeLine = (stateCode: string, familySize: number): number =>
  lineFor(stateCode).first + (familySize - 1) * lineFor(stateCode).step;
