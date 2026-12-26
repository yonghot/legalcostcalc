import {
  GUIDE_FACTS,
  MATTER_FACT_GROUPS,
  PAYING_LESS,
  STATE_FACT_GROUPS,
  type FactGroupInfo,
} from "@/lib/constants/fact-groups";
import {
  findFacts,
  findFactsInAllStates,
  type FactKey,
  type OfficialFact,
} from "@/lib/repositories/official-facts-repository";
import { datedAmount } from "@/lib/utils/dated-amount";

export type { FactKey, OfficialFact };

export interface FactGroup {
  id: string;
  heading: string;
  facts: readonly OfficialFact[];
}

/** A government fee that can be added to a total: one plain amount. */
export interface FilingFee {
  id: string;
  label: string;
  amount: number;
  source: { label: string; url: string };
  /** The same filing's other amounts, so the added one is not read as the only one. */
  note?: string;
}

/** Where both stand, the second says less than the first. */
const SAID_BY: Readonly<Record<string, string>> = { "first-offense-fine": "first-offense-penalty" };

/** The state's own figures, or the federal one where the state has none. */
export function getFacts(stateCode: string, key: FactKey): readonly OfficialFact[] {
  const own = findFacts(stateCode, key);
  return own.length > 0 ? own : findFacts("US", key);
}

function fill(groups: readonly FactGroupInfo[], stateCode: string, stateName: string): FactGroup[] {
  return groups
    .map(({ id, heading, facts }) => {
      const found = facts.flatMap((key) => getFacts(stateCode, key));
      const ids = new Set(found.map((fact) => fact.id));
      return {
        id,
        heading: heading.replace("{state}", stateName),
        facts: found.filter((fact) => !ids.has(SAID_BY[fact.id] ?? "")),
      };
    })
    .filter((group) => group.facts.length > 0);
}

export const matterFactGroups = (stateCode: string, stateName: string, categorySlug: string): FactGroup[] => {
  // The state's own waiver stands under "Help with the cost"; the general one would say it twice.
  const ownWaiver = findFacts(stateCode, "all/fee-waiver").length > 0;
  return fill(MATTER_FACT_GROUPS[categorySlug] ?? [], stateCode, stateName).filter((group) => !(ownWaiver && group.id === "fee-waiver"));
};

// A state civil court's fee waiver does not reach federal fees, a criminal case or a closing.
const NO_STATE_WAIVER: ReadonlySet<string> = new Set(["bankruptcy", "immigration", "criminal-defense", "dui", "real-estate"]);

export const payingLessGroup = (stateCode: string, stateName: string, categorySlug: string): FactGroup | null => {
  const facts = NO_STATE_WAIVER.has(categorySlug) ? PAYING_LESS.facts.filter((key) => key !== "all/fee-waiver") : PAYING_LESS.facts;
  return fill([{ ...PAYING_LESS, facts }], stateCode, stateName)[0] ?? null;
};

export const guideFactGroup = (): FactGroup => fill([GUIDE_FACTS], "US", "")[0]!;

export const stateFactGroups = (stateCode: string, stateName: string): FactGroup[] =>
  fill(STATE_FACT_GROUPS, stateCode, stateName);

export const factsByState = (key: FactKey): ReadonlyMap<string, readonly OfficialFact[]> => {
  const byState = new Map<string, OfficialFact[]>();
  for (const fact of findFactsInAllStates(key)) byState.set(fact.state, [...(byState.get(fact.state) ?? []), fact]);
  return byState;
};

/** How many official figures of its own a state has for a matter: what makes its page different from the others. */
export function ownFactCount(stateCode: string, categorySlug: string): number {
  return (MATTER_FACT_GROUPS[categorySlug] ?? [])
    .flatMap((group) => group.facts)
    .filter((key) => findFacts(stateCode, key).length > 0).length;
}

const ADDABLE: Readonly<Record<string, readonly FactKey[]>> = {
  divorce: ["divorce/filing-fee"],
  bankruptcy: ["bankruptcy/filing-fee-chapter-7", "bankruptcy/filing-fee-chapter-13"],
  immigration: ["immigration/uscis-fee-i130", "immigration/uscis-fee-i485", "immigration/uscis-fee-n400"],
};
const ONE_AMOUNT = /^\$([\d,]+)(?=$| paper)/;
const ONLINE_AMOUNT = /^\$[\d,]+ paper, (\$[\d,]+) online$/;
const CHILD_ON_PAPER = /under 14 filing with a parent: (\$[\d,]+) paper/;

/** The government fees a calculation can add. More than one: the visitor says which filing it is. */
export function filingFees(stateCode: string, categorySlug: string): FilingFee[] {
  return (ADDABLE[categorySlug] ?? []).flatMap((key) =>
    getFacts(stateCode, key).flatMap((fact) => {
      // A fee about to change is not one plain amount.
      const amount = datedAmount(fact)?.match(ONE_AMOUNT)?.[1];
      if (!amount) return [];
      const online = datedAmount(fact)!.match(ONLINE_AMOUNT)?.[1];
      const child = fact.summary.match(CHILD_ON_PAPER)?.[1];
      return [
        {
          id: fact.id,
          label: online ? `${fact.label}, on paper` : fact.label,
          amount: Number(amount.replace(/,/g, "")),
          source: fact.sources[0]!,
          note: online ? `${online} online${child ? `; ${child} on paper for a child under 14 filing with a parent` : ""}` : undefined,
        },
      ];
    }),
  );
}
