import { STATES } from "@/lib/constants/states";
import { isIndexable } from "@/lib/index-policy";
import { chapter13LawyerFee } from "@/lib/seo/pair-text";
import { TABLE_WORDS, tableFigure } from "@/lib/seo/table-words";
import { getDivorceFacts, jointFee } from "@/lib/services/divorce-court-facts-service";
import type { FactKey } from "@/lib/services/official-facts-service";
import { formatFee } from "@/lib/utils/format";

export interface StateTable {
  columns: readonly string[];
  rows: readonly { slug: string; name: string; href: string; cells: readonly (string | null)[] }[];
}

const capital = (text: string | null): string | null => (text ? text.charAt(0).toUpperCase() + text.slice(1) : null);

type Column = readonly [label: string, cell: (stateCode: string) => string | null];

const fact = (key: FactKey) => (stateCode: string): string | null => tableFigure(stateCode, key);

const chapter13 = (stateCode: string): string | null =>
  TABLE_WORDS[`${stateCode}/bankruptcy/chapter-13-lawyer-fee`] ?? chapter13LawyerFee(stateCode);

function divorceFee(stateCode: string): string | null {
  const fee = getDivorceFacts(stateCode).filingFee;
  if (fee.status === "not-verified" || fee.amount === undefined) return null;
  const words = TABLE_WORDS[`${stateCode}/divorce/filing-fee`] ?? fee.short;
  if (words) return words;
  const children = fee.withChildren === undefined ? "" : `; ${formatFee(fee.withChildren)} with minor children`;
  const joint = jointFee(stateCode);
  const jointChildren = fee.jointWithChildren === undefined ? "" : ` (${formatFee(fee.jointWithChildren)} with minor children)`;
  const together = joint ? `; ${joint} filing together${jointChildren}` : "";
  const only = fee.places?.length === 1 ? ` (${fee.places[0]!.name})` : "";
  return `${formatFee(fee.amount)}${children}${together}${only}`;
}

const COLUMNS: Readonly<Record<string, readonly Column[]>> = {
  divorce: [
    ["Court filing fee", divorceFee],
    ["Waiting period", fact("divorce/waiting-period")],
  ],
  dui: [
    ["Fine and jail for a first offense", fact("dui/first-offense-penalty")],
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
    ["Standard Chapter 13 lawyer's fee", chapter13],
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
