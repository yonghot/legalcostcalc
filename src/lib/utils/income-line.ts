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
  /** Whole dollars between the two: a gap over the line never rounds to $0. */
  gap: number;
}

export const peopleText = (people: number): string => (people === 1 ? "1 person" : `${people} people`);

/** Form 122A-1, lines 12 to 14: the monthly average times 12, set against the line. */
export function compareIncome(stateCode: string, people: number, monthly: number): IncomeCheck {
  const yearly = Math.round(monthly * 1200) / 100;
  const line = incomeLine(stateCode, people);
  const over = yearly > line;
  return { stateCode, people, monthly, yearly, line, over, gap: over ? Math.ceil(yearly - line) : Math.floor(line - yearly) };
}
