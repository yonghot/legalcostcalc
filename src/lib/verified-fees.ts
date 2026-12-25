import { casePhrase } from "@/lib/constants/case-words";
import { rangeText, splitFeeLine } from "@/lib/fee-lines";
import {
  getDivorceFacts,
  type DivorceFactSource,
} from "@/lib/services/divorce-court-facts-service";
import type { Complexity } from "@/lib/types";

export interface VerifiedFee {
  item: string;
  amount: string;
  sources: readonly DivorceFactSource[];
  checkedOn: string;
}

export const UNVERIFIED_COURT_FEE_LINE = "Court filing fee (depends on the state, court and case type)";

const SEEDED_COURT_FEE_LINE = /^Court filing fee \(\$/;
const PLAIN_AMOUNT = /^\$[\d,]+(?:–\$[\d,]+)?$/;

const lineName = (line: string) => line.replace(/\s*\(.*$/, "");

const lowerFirst = (value: string) => value.charAt(0).toLowerCase() + value.slice(1);

export function verifiedFeeLine(fee: VerifiedFee): string {
  return `${fee.item} (${fee.amount})`;
}

export function isPlainAmount(fee: VerifiedFee): boolean {
  return PLAIN_AMOUNT.test(fee.amount);
}

export function findVerifiedFee(stateCode: string, categorySlug: string): VerifiedFee | null {
  if (categorySlug !== "divorce") return null;
  const fact = getDivorceFacts(stateCode).filingFee;
  if (fact.status === "not-verified") return null;
  return {
    item: fact.status === "set-locally" ? "Court filing fee, set locally" : "Court filing fee",
    amount: lowerFirst(fact.summary),
    sources: fact.sources,
    checkedOn: fact.checkedOn,
  };
}

export function verifiedFeeForLine(
  line: string,
  stateCode: string,
  categorySlug: string,
): VerifiedFee | null {
  const fee = findVerifiedFee(stateCode, categorySlug);
  return fee && line === verifiedFeeLine(fee) ? fee : null;
}

/** A page's fee list: the moderate tier's lines, led by a filing fee only the simple tier names (Chapter 7 beside Chapter 13). */
export function pageFeeLines(costs: readonly { complexity: string; commonFees: readonly string[] }[]): string[] {
  const linesOf = (complexity: string) => costs.find((row) => row.complexity === complexity)?.commonFees ?? [];
  const moderate = linesOf("moderate");
  const named = new Set(moderate.map(lineName));
  return [...linesOf("simple").filter((line) => /filing fee/i.test(line) && !named.has(lineName(line))), ...moderate];
}

/** Items that another case lists under another name. */
const LISTED_AS: Readonly<Record<string, string>> = {
  "Alcohol education program": "Alcohol treatment program",
  "Investigation costs": "Private investigation",
  "Discovery costs": "Discovery and deposition costs",
  "Medical records and bills": "Medical records fee",
  "Expert medical opinion": "Medical expert testimony",
};

const itemOf = (name: string) => name.replace(/ fees?$/, "");

/** What the other cases use for an item, where it differs: "$200–$500 with a license hearing and a class". */
export function otherCaseAmounts(
  line: string,
  category: string,
  others: readonly { complexity: Complexity; commonFees: readonly string[] }[],
): string[] {
  const { name, amount } = splitFeeLine(line);
  return others.flatMap(({ complexity, commonFees }) =>
    commonFees.map(splitFeeLine).flatMap((other) => {
      if (other.amount === null || other.amount === amount) return [];
      const inCase = casePhrase(category, complexity);
      if (itemOf(other.name) === itemOf(name)) return [`${rangeText(other.amount)} ${inCase}`];
      return other.name === LISTED_AS[name] ? [`${other.name}, ${rangeText(other.amount)}, ${inCase}`] : [];
    }),
  );
}

export function presentCommonFees(
  lines: readonly string[],
  stateCode: string,
  categorySlug: string,
): string[] {
  const verified = findVerifiedFee(stateCode, categorySlug);
  return lines.map((line) => {
    if (!SEEDED_COURT_FEE_LINE.test(line)) return line;
    return verified ? verifiedFeeLine(verified) : UNVERIFIED_COURT_FEE_LINE;
  });
}
