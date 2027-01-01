import data from "@/data/small-estate.json";
import { STATE_MAP } from "@/lib/constants/states";
import type { HousePath, SmallEstateChoice, SmallEstateRule } from "@/lib/types/small-estate";
import { proseState } from "@/lib/utils/format";

const nameOf = (rule: SmallEstateRule) => STATE_MAP.get(rule.state)!.name;
/** Words of a rule that closes the route only with a house that has to go through probate. */
const PROBATE_HOUSE = /\balone\b|passes on its own|through probate/;
const named = (keep: (rule: SmallEstateRule) => boolean) => SMALL_ESTATES.filter(keep).map((rule) => proseState(nameOf(rule)));

export const SMALL_ESTATES: readonly SmallEstateRule[] = (data as unknown as SmallEstateRule[])
  .slice()
  .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));

/** The day most of the official pages were read. */
export const SMALL_ESTATES_READ_ON = "2027-01-02";

export const smallEstateOf = (stateCode: string): SmallEstateRule => SMALL_ESTATES.find((rule) => rule.state === stateCode)!;

/** What goes to the browser with the form. */
export const smallEstateChoices = (): SmallEstateChoice[] =>
  SMALL_ESTATES.map((rule) => {
    const choice: Partial<SmallEstateRule> = { ...rule };
    delete choice.sources;
    delete choice.checkedOn;
    return choice as SmallEstateChoice;
  });

export interface SmallEstateSpread {
  lowest: SmallEstateRule;
  highest: SmallEstateRule;
  /** Names of places without a dollar limit at any time, and of those where none could be confirmed. */
  unlimited: string[];
  unconfirmed: string[];
  usualWait: { days: number; places: number };
  longestWait: { days: number; names: string[] };
  noWait: string[];
  kinds: { holder: number; filed: number; court: number };
  /** Closed only by a house that does not go to someone else by itself. */
  house: { passes: string[]; barred: string[]; ownedAlone: string[]; notSaid: string[] };
  /** An earlier death had a lower limit, and the line in the table does not name a year. */
  lowerBefore: string[];
}

export function smallEstateSpread(): SmallEstateSpread {
  const withLimit = SMALL_ESTATES.filter((rule) => rule.limit !== null).sort((a, b) => a.limit! - b.limit!);
  const waits = new Map<number, number>();
  for (const { wait } of SMALL_ESTATES) if (wait !== null) waits.set(wait, (waits.get(wait) ?? 0) + 1);
  const [days, places] = [...waits].sort((a, b) => b[1] - a[1])[0]!;
  const longest = Math.max(...waits.keys());
  const kind = (name: SmallEstateRule["kind"]) => SMALL_ESTATES.filter((rule) => rule.kind === name).length;
  const house = (path: HousePath) => named((rule) => rule.house === path);
  return {
    lowest: withLimit[0]!,
    highest: withLimit[withLimit.length - 1]!,
    unlimited: named((rule) => rule.confirmed && rule.limit === null),
    unconfirmed: named((rule) => !rule.confirmed),
    usualWait: { days, places },
    longestWait: { days: longest, names: named((rule) => rule.wait === longest) },
    noWait: named((rule) => rule.wait === 0 && !/found/.test(rule.waitText)),
    kinds: { holder: kind("holder"), filed: kind("filed"), court: kind("court") },
    house: {
      passes: house("passes"),
      barred: house("barred"),
      ownedAlone: named((rule) => rule.house === "barred" && PROBATE_HOUSE.test(rule.houseText ?? "")),
      notSaid: named((rule) => rule.house === "barred" && !PROBATE_HOUSE.test(rule.houseText ?? "")),
    },
    lowerBefore: named((rule) => rule.periods.length > 1 && !/death in/.test(rule.limitText)),
  };
}
