import rates from "@/data/lawyer-rates.json";

const STATES: Readonly<Record<string, number>> = rates.states;

export const LAWYER_RATE_SOURCE = {
  url: rates.source,
  name: "Clio",
  updated: rates.updated,
  readOn: rates.readOn,
} as const;

export const NATIONAL_LAWYER_RATE = rates.national;

export const findLawyerRate = (stateCode: string): number | null => STATES[stateCode.toUpperCase()] ?? null;
