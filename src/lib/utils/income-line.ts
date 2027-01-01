import { incomeLine } from "@/lib/constants/chapter7-income";

export const MAX_HOUSEHOLD = 12;
export const MAX_MONTHLY_INCOME = 1_000_000;

export interface IncomeCheck {
  stateCode: string;
  people: number;
  monthly: number;
  yearly: number;
  line: number;
  over: boolean;
  gap: number;
}

export const peopleText = (people: number): string => (people === 1 ? "1 person" : `${people} people`);

/** Form 122A-1, lines 12 to 14: the monthly average, in dollars and cents, times 12, set against the line. */
export function compareIncome(stateCode: string, people: number, average: number): IncomeCheck {
  const monthly = Math.round(average * 100);
  const yearly = monthly * 12;
  const line = incomeLine(stateCode, people);
  const gap = yearly - line * 100;
  return { stateCode, people, monthly: monthly / 100, yearly: yearly / 100, line, over: gap > 0, gap: Math.abs(gap) / 100 };
}
