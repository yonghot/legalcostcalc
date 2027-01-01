import stateFacts from "@/data/state-facts.json";
import { findAllDivorceFacts, type DivorceFact } from "@/lib/repositories/divorce-court-facts-repository";
import { formatFee } from "@/lib/utils/format";

export interface OfficialFact {
  /** Two-letter code, or "US" for a federal figure that holds in every state. */
  state: string;
  matter: string;
  id: string;
  label: string;
  /** Court district or county, where one state has several figures. */
  place?: string;
  /** One or two plain sentences, complete with every condition that changes the answer. */
  summary: string;
  /** The fact as a sentence of its own, for a page's first lines. */
  lead?: string;
  /** The figure alone, short enough for a table cell. */
  amount: string | null;
  exceptions: readonly string[];
  /** `amount`: the figure from `date` on, where the change moves the printed one. */
  upcoming: { date: string; change: string; amount?: string } | null;
  sources: readonly { label: string; url: string }[];
  checkedOn: string;
}

/** "matter/id", for example "dui/license-suspension". */
export type FactKey = `${string}/${string}`;

const DIVORCE_LABELS = { filingFee: "Court filing fee", residency: "Living in the state first" } as const;
const DIVORCE_IDS = { filingFee: "filing-fee", residency: "residency" } as const;
// A county's own amount never stands alone: only a statewide fee or figures from two or more counties are short.
function shortAmount(fact: Exclude<DivorceFact, { status: "not-verified" }>): string | null {
  const { status, amount, withChildren, places } = fact;
  if (amount === undefined) return null;
  if (status === "set-locally") {
    if ((places?.length ?? 0) < 2) return null;
    const all = [amount, withChildren ?? []].flat();
    const low = Math.min(...all);
    const high = Math.max(...all);
    return formatFee(low === high ? low : [low, high]);
  }
  return withChildren === undefined ? formatFee(amount) : `${formatFee(amount)} or ${formatFee(withChildren)}`;
}

function fromDivorceFact(state: string, kind: keyof typeof DIVORCE_IDS, fact: DivorceFact): OfficialFact[] {
  if (fact.status === "not-verified") return [];
  return [
    {
      state,
      matter: "divorce",
      id: DIVORCE_IDS[kind],
      label: DIVORCE_LABELS[kind],
      summary: `${fact.summary.replace(/–/g, " to ")}${/[.)]$/.test(fact.summary) ? "" : "."}`,
      amount: kind === "filingFee" ? shortAmount(fact) : null,
      exceptions: [],
      upcoming: null,
      sources: fact.sources.map((source) => ({ label: source.citation, url: source.url })),
      checkedOn: fact.checkedOn,
    },
  ];
}

const FACTS: readonly OfficialFact[] = [
  ...(stateFacts as unknown as OfficialFact[]),
  ...findAllDivorceFacts().flatMap(([state, facts]) => [
    ...fromDivorceFact(state, "filingFee", facts.filingFee),
    ...fromDivorceFact(state, "residency", facts.residency),
  ]),
];

const byScope = new Map<string, OfficialFact[]>();
for (const fact of FACTS) {
  const key = `${fact.state}:${fact.matter}/${fact.id}`;
  byScope.set(key, [...(byScope.get(key) ?? []), fact]);
}

export const findFacts = (scope: string, key: FactKey): readonly OfficialFact[] =>
  byScope.get(`${scope}:${key}`) ?? [];

export const findFactsInAllStates = (key: FactKey): readonly OfficialFact[] =>
  FACTS.filter((fact) => fact.state !== "US" && `${fact.matter}/${fact.id}` === key);

export const findAllFacts = (): readonly OfficialFact[] => FACTS;
