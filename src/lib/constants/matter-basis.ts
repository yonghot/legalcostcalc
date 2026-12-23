// Keep cost data out of this file: client components import it.
export const CASE_EXPENSE_MATTERS: ReadonlySet<string> = new Set(["personal-injury"]);
export const FEE_ONLY_MATTERS: ReadonlySet<string> = new Set(["real-estate"]);

export interface FigureBasis {
  isTotal: boolean;
  covers: string;
  noun: string;
  nouns: string;
  /** Goes before "table", "band" or "midpoint". */
  kind: string;
  /** What a sentence calls the dollar figure itself: "moves the total", "moves the attorney fee". */
  amount: string;
  median: string;
  estimate: string;
  /** Follows the matter's name in a title: "divorce cost in Texas", "personal injury case expenses in Texas". */
  inTitles: string;
  heading: string;
  resultLabel: string;
  tag: string;
}

const TOTAL_COST: FigureBasis = {
  isTotal: true,
  covers: "total cost",
  noun: "cost",
  nouns: "costs",
  kind: "",
  amount: "total",
  median: "median",
  estimate: "estimate",
  inTitles: "cost",
  heading: "Cost",
  resultLabel: "Estimated Total Cost",
  tag: "",
};

const CASE_EXPENSES: FigureBasis = {
  isTotal: false,
  covers: "case expenses",
  noun: "case expense",
  nouns: "case expenses",
  kind: "case-expense ",
  amount: "case expense",
  median: "case-expense median",
  estimate: "case-expense estimate",
  inTitles: "case expenses",
  heading: "Case Expenses",
  resultLabel: "Estimated Case Expenses (attorney fee not included)",
  tag: " (case expenses)",
};

const ATTORNEY_FEES: FigureBasis = {
  isTotal: false,
  covers: "attorney fees",
  noun: "attorney fee",
  nouns: "attorney fees",
  kind: "attorney-fee ",
  amount: "attorney fee",
  median: "attorney-fee median",
  estimate: "attorney-fee estimate",
  inTitles: "attorney fees",
  heading: "Attorney Fees",
  resultLabel: "Estimated Attorney Fees (not total closing costs)",
  tag: " (attorney fees)",
};

export function figureBasis(categorySlug: string): FigureBasis {
  if (CASE_EXPENSE_MATTERS.has(categorySlug)) return CASE_EXPENSES;
  if (FEE_ONLY_MATTERS.has(categorySlug)) return ATTORNEY_FEES;
  return TOTAL_COST;
}
