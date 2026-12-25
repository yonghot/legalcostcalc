// Keep cost data out of this file: client components import it.
import type { Complexity } from "@/lib/types";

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
  /** Stands under a range: what the one figure is, and that its parts are not known. */
  coverage: string;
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
  coverage:
    "One modeled figure for the whole matter. We have no split between lawyer and court costs, so we cannot say how much of it is the fees below.",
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
  coverage:
    "One modeled figure for all the case expenses. We have no split between them. The attorney's fee is separate, a share of any recovery.",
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
  coverage: "One modeled figure for the attorney's fee. Title search, recording and other closing costs are separate.",
  tag: " (attorney fees)",
};

export function figureBasis(categorySlug: string): FigureBasis {
  if (CASE_EXPENSE_MATTERS.has(categorySlug)) return CASE_EXPENSES;
  if (FEE_ONLY_MATTERS.has(categorySlug)) return ATTORNEY_FEES;
  return TOTAL_COST;
}

/** Mostly without a court: "court costs" would not say what else the figure holds. */
const OUT_OF_COURT: ReadonlySet<string> = new Set(["immigration", "estate-planning"]);

const inItsWords = (categorySlug: string, text: string) =>
  OUT_OF_COURT.has(categorySlug) ? text.replace("lawyer and court costs", "the lawyer's fee and the other costs") : text;

/** Follows a text that names the parts of a cost, on the matters whose figure is a total. */
export const oneFigure = (categorySlug: string): string =>
  inItsWords(
    categorySlug,
    "The estimates on this page are not broken into these parts. Each is one modeled figure for the whole matter, with no split between lawyer and court costs.",
  );

export function coverageLine(categorySlug: string, complexity: Complexity): string {
  const coverage = inItsWords(categorySlug, figureBasis(categorySlug).coverage);
  if (categorySlug === "dui") return `${coverage} It is not a plea price or a trial price; we have no separate figure for either.`;
  return categorySlug === "bankruptcy" && complexity !== "simple"
    ? `${coverage} It does not include what is repaid to creditors.`
    : coverage;
}

/** Stands before the hour figures made by dividing an estimate by a rate. */
export function hoursNote(categorySlug: string): string {
  return figureBasis(categorySlug).isTotal
    ? inItsWords(
        categorySlug,
        "The hours below treat a whole estimate as lawyer time. We have no split between lawyer and court costs, so they are arithmetic, not a count of hours billed.",
      )
    : "The hours below treat the whole fee as time billed by the hour. They are arithmetic, not a count of hours billed.";
}
