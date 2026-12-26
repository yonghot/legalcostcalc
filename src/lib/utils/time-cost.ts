/** What-if steps for the hours: round numbers, not estimates of a case. */
export const HOUR_STEPS = [5, 10, 20, 40] as const;
export const EXAMPLE_HOURS = 10;
export const MAX_HOURS = 2000;
export const MAX_RATE = 5000;

export interface TimeCost {
  lawyer: number;
  fee: number;
  total: number;
}

export function timeCost(hours: number, rate: number, fee = 0): TimeCost {
  const lawyer = Math.round(hours * rate * 100) / 100;
  return { lawyer, fee, total: lawyer + fee };
}

/** How many hours a flat fee would pay for at a rate. */
export const hoursInQuote = (quote: number, rate: number): number => Math.round((quote / rate) * 10) / 10;
