/** passes: a house or land can go this way. apart: it cannot, but the rest still can. barred: owning one closes the route. ask: not settled by what could be read. */
export type HousePath = "passes" | "apart" | "barred" | "ask";

export interface LimitPeriod {
  from: string | null;
  to: string | null;
  limit: number;
}

export interface NamedLink {
  name: string;
  url: string;
}

export interface OtherWay {
  text: string;
  /** The most the estate can be worth for it, where it has a limit of its own. */
  most: number | null;
}

/** One state's short route for a small estate, as its official pages give it. */
export interface SmallEstateRule {
  state: string;
  route: string;
  /** Who gets the paper: the bank or other holder, a court or clerk, or a judge in a short case. */
  kind: "holder" | "filed" | "court" | null;
  /** False where no official page with the limit could be read. */
  confirmed: boolean;
  /** Null with confirmed: no dollar limit. */
  limit: number | null;
  limitText: string;
  /** Filled where the limit goes by the date of death. */
  periods: readonly LimitPeriod[];
  /** The day the limit took effect and the one before it, where no text says which holds for an earlier death. */
  since: { day: string; was: number | null; text: string | null } | null;
  /** No dollar limit once the death is this many years ago. */
  freeAfter: number | null;
  /** The limit when there is no house or land, where the two have their own. */
  noHouse: number | null;
  spouse: { limit: number; question: string } | null;
  counts: string | null;
  /** Days after the death; null where no wait could be read. */
  wait: number | null;
  waitText: string;
  house: HousePath;
  houseWithWill: HousePath | null;
  houseShort: string;
  houseText: string | null;
  /** unnamed: the law lists the people who may use the route and does not mention a will. */
  will: "either" | "none" | "ask" | "unnamed";
  willText: string | null;
  also: string | null;
  goes: string | null;
  fee: string | null;
  other: readonly OtherWay[];
  form: NamedLink | null;
  sources: readonly NamedLink[];
  checkedOn: string;
}

/** What the browser gets: the sources stand in the table only. */
export type SmallEstateChoice = Omit<SmallEstateRule, "sources" | "checkedOn">;
