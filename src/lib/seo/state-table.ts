import { STATES } from "@/lib/constants/states";
import { isIndexable } from "@/lib/index-policy";
import { chapter13LawyerFee } from "@/lib/seo/pair-text";
import { getDivorceFacts } from "@/lib/services/divorce-court-facts-service";
import { getFacts, type FactKey } from "@/lib/services/official-facts-service";
import { datedAmount } from "@/lib/utils/dated-amount";
import { formatFee } from "@/lib/utils/format";

export interface StateTable {
  columns: readonly string[];
  rows: readonly { slug: string; name: string; href: string; cells: readonly (string | null)[] }[];
}

/** Stands in place of a figure that is a rule, or that misleads without its condition. */
export const TABLE_WORDS: Readonly<Record<string, string>> = {
  "NC/dui/first-offense-penalty": "24 hours to 6 months; fine up to $1,000",
  "FL/dui/license-suspension": "180 days to 1 year on conviction",
  "ID/dui/license-suspension": "90 to 180 days on conviction",
  "MA/dui/license-suspension": "1 year, or 45 to 90 days with a course",
  "MD/dui/license-suspension": "180 days (0.08+); 270 days (refusal)",
  "NJ/dui/license-suspension": "Until an interlock is fitted (under 0.15%)",
  "PA/dui/license-suspension": "None (0.08 to 0.099); 12 months (0.10+)",
  "SC/dui/license-suspension": "Until interlock enrollment; 6 months (refusal)",
  "CA/bankruptcy/homestead-exemption": "The county's median house price, within limits",
  "FL/bankruptcy/homestead-exemption": "No dollar cap; acreage limit",
  "AL/criminal-defense/offense-maximums": "1 year / $6,000; 5 years / $7,500",
  "CO/criminal-defense/offense-maximums": "364 days / $1,000; usually 18 months / $100,000",
  "CT/criminal-defense/offense-maximums": "364 days / $2,000; 3 years / $3,500",
  "GA/criminal-defense/offense-maximums": "12 months / $5,000 (misdemeanor)",
  "IL/criminal-defense/offense-maximums": "Under 1 year / $2,500; 3 years / $25,000",
  "IN/criminal-defense/offense-maximums": "365 days / $5,000; 2.5 years / $10,000",
  "OK/criminal-defense/offense-maximums": "1 year / $500; 2 years",
  "RI/criminal-defense/offense-maximums": "1 year / $1,000 (misdemeanor)",
  "TN/criminal-defense/offense-maximums": "11 months 29 days / $2,500; 6 years / $3,000",
  "WI/criminal-defense/offense-maximums": "9 months / $10,000; 3 years 6 months / $10,000",
  "MO/criminal-defense/public-defender-fee": "A share, if the person can pay",
  "RI/criminal-defense/public-defender-fee": "Free",
  "NH/personal-injury/time-limit": "3 years",
  "TN/personal-injury/time-limit": "1 year",
  "DE/fees/contingency-limit": "35%, 25%, 10% (medical only)",
  "FL/fees/contingency-limit": "33 1/3% to 40% of the first $1 million",
  "HI/fees/contingency-limit": "25% in claims against the State",
  "IA/fees/contingency-limit": "The court decides (medical)",
  "IL/fees/contingency-limit": "33 1/3% (medical only)",
  "KS/fees/contingency-limit": "The court approves it (medical)",
  "ME/fees/contingency-limit": "33 1/3%, 25%, 20% (medical only)",
  "MI/fees/contingency-limit": "One third",
  "NY/fees/contingency-limit": "30% to 10% (medical only)",
  "SD/fees/contingency-limit": "No set limit",
  "TN/fees/contingency-limit": "One third (medical only)",
  "UT/fees/contingency-limit": "33 1/3% (medical only)",
  "WA/fees/contingency-limit": "The court decides (medical)",
  "AK/real-estate/transfer-tax": "None",
  "MT/real-estate/transfer-tax": "None",
  "ND/real-estate/transfer-tax": "None",
  "CT/divorce/waiting-period": "2 days after the return date",
  "NJ/divorce/waiting-period": "Marriage broken for 6 months",
  "NM/divorce/waiting-period": "30 days to answer, unless both agree",
  "OR/divorce/waiting-period": "None",
  "NY/divorce/waiting-period": "Marriage broken for 6 months",
  "SC/divorce/waiting-period": "1 year apart (no-fault)",
  "WV/divorce/waiting-period": "1 year apart, unless both admit differences",
  "GA/estate-planning/small-estate-limit": "No dollar limit: no will, no debts, heirs agree",
  "NH/estate-planning/small-estate-limit": "No dollar limit: only some heirs",
};

const capital = (text: string | null): string | null => (text ? text.charAt(0).toUpperCase() + text.slice(1) : null);

type Column = readonly [label: string, cell: (stateCode: string) => string | null];

export function tableFigure(stateCode: string, key: FactKey): string | null {
  const [first] = getFacts(stateCode, key);
  return first ? (TABLE_WORDS[`${stateCode}/${key}`] ?? datedAmount(first)) : null;
}

const fact = (key: FactKey) => (stateCode: string): string | null => tableFigure(stateCode, key);

function divorceFee(stateCode: string): string | null {
  const fee = getDivorceFacts(stateCode).filingFee;
  if (fee.status === "not-verified" || fee.amount === undefined) return null;
  if (fee.short) return fee.short;
  const children = fee.withChildren === undefined ? "" : `; ${formatFee(fee.withChildren)} with minor children`;
  return `${formatFee(fee.amount)}${children}`;
}

const COLUMNS: Readonly<Record<string, readonly Column[]>> = {
  divorce: [
    ["Court filing fee", divorceFee],
    ["Waiting period", fact("divorce/waiting-period")],
  ],
  dui: [
    ["First-offense penalty", fact("dui/first-offense-penalty")],
    ["License suspension", fact("dui/license-suspension")],
  ],
  "criminal-defense": [
    ["Longest sentence / highest fine: top misdemeanor; lowest felony", fact("criminal-defense/offense-maximums")],
    ["Fee for a public defender", fact("criminal-defense/public-defender-fee")],
  ],
  "personal-injury": [
    ["Time limit to sue", fact("personal-injury/time-limit")],
    ["Court filing fee", fact("personal-injury/court-filing-fee")],
    ["Limit on the lawyer's share", fact("fees/contingency-limit")],
  ],
  bankruptcy: [
    ["Chapter 13 lawyer's fee the court allows", chapter13LawyerFee],
    ["Home equity protected", fact("bankruptcy/homestead-exemption")],
    ["Car equity protected", fact("bankruptcy/vehicle-exemption")],
  ],
  "real-estate": [["Transfer tax", fact("real-estate/transfer-tax")]],
  "estate-planning": [["Small estate limit", fact("estate-planning/small-estate-limit")]],
};

/** The short official figures of a matter in every state; null for a matter with federal figures only. */
export function stateTable(categorySlug: string): StateTable | null {
  const columns = COLUMNS[categorySlug];
  if (!columns) return null;
  return {
    columns: columns.map(([label]) => label),
    rows: [...STATES]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(({ code, slug, name }) => ({
        slug,
        name,
        href: isIndexable(code, categorySlug) ? `/${slug}/${categorySlug}-cost` : `/${slug}#${categorySlug}`,
        cells: columns.map(([, cell]) => capital(cell(code))),
      })),
  };
}
