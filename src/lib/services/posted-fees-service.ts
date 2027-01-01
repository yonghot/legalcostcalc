import survey from "@/data/posted-fees.json";
import { formatDate } from "@/lib/content-dates";
import type { PostedFees, PostedKind } from "@/lib/types/posted-fees";

interface Price {
  kind: string;
  firm: number;
  state: string;
  form: string;
  low: number;
  high: number;
  courtFee: string;
  /** Of a first DUI: "extra", "included" or "not said". */
  trial?: string;
  licenseHearing?: boolean;
  /** Of a living trust package: what the page names as part of it. */
  will?: boolean;
  powers?: boolean;
  deed?: boolean;
}

const PRICES: readonly Price[] = survey.prices;

/** "January 1 and 2, 2027": the days the prices were read. */
export function readDays(): string {
  const [first, last] = [survey.readOn[0]!, survey.readOn[survey.readOn.length - 1]!];
  if (first === last) return formatDate(first, "day");
  const word = survey.readOn.length === 2 ? "and" : "to";
  if (first.slice(0, 7) !== last.slice(0, 7)) return `${formatDate(first, "day")} ${word} ${formatDate(last, "day")}`;
  return formatDate(first, "day").replace(",", ` ${word} ${Number(last.slice(8))},`);
}

export const surveyYear = (): number => Number(survey.readOn[0]!.slice(0, 4));

const NAME: Readonly<Record<PostedKind, string>> = {
  ch7: "posted Chapter 7 fees",
  ch13: "posted Chapter 13 fees",
  "divorce-uncontested": "posted fees for a divorce both spouses agree on",
  "divorce-uncontested-kids": "posted fees for a divorce both spouses agree on, with minor children",
  "dui-first": "posted fees for a first DUI",
  will: "posted fees for a will",
  "will-package": "posted fees for a will with powers of attorney and health care papers",
  "will-package-couple": "posted fees for a couple's wills with powers of attorney and health care papers",
  trust: "posted fees for a living trust package",
  "trust-couple": "posted fees for a couple's living trust package",
};

/** Work with a court filing fee the client pays: only prices that leave it out can be compared. */
const WITH_FILING: ReadonlySet<string> = new Set(["ch7", "ch13", "divorce-uncontested", "divorce-uncontested-kids"]);

export const MIN_FIRMS = 10;
export const MIN_STATES = 5;
export const MAX_STATE_SHARE = 0.3;

const middleOf = (price: Price): number => (price.low + price.high) / 2;

/** The value a given part of the way up a sorted list, in whole dollars. */
function at(sorted: readonly number[], part: number): number {
  const place = (sorted.length - 1) * part;
  const below = Math.floor(place);
  const above = Math.min(below + 1, sorted.length - 1);
  return Math.round(sorted[below]! + (sorted[above]! - sorted[below]!) * (place - below));
}

/** One price per firm: a firm with two offices or two districts counts once, at their middle. */
function byFirm(prices: readonly Price[]): Map<number, number> {
  const all = new Map<number, number[]>();
  for (const price of prices) all.set(price.firm, [...(all.get(price.firm) ?? []), middleOf(price)]);
  return new Map([...all].map(([firm, values]) => [firm, values.reduce((sum, value) => sum + value, 0) / values.length]));
}

const ofKind = (kind: PostedKind): readonly Price[] => PRICES.filter((price) => price.kind === kind);
const counted = (price: Price): boolean => price.form !== "from" && (price.courtFee === "not included" || !WITH_FILING.has(price.kind));

/** The posted flat fees of one kind, the court's fee not in them; null where too few firms post one. */
export function postedFees(kind: PostedKind): PostedFees | null {
  const prices = ofKind(kind).filter(counted);
  const firms = byFirm(prices);
  const perState = new Map<string, Set<number>>();
  for (const { state, firm } of prices) perState.set(state, (perState.get(state) ?? new Set()).add(firm));
  const most = Math.max(0, ...[...perState.values()].map((set) => set.size));
  if (firms.size < MIN_FIRMS || perState.size < MIN_STATES || most > firms.size * MAX_STATE_SHARE) return null;
  const sorted = [...firms.values()].sort((a, b) => a - b);
  return {
    kind,
    name: NAME[kind],
    read: readDays(),
    firms: firms.size,
    states: perState.size,
    low: at(sorted, 0.25),
    middle: at(sorted, 0.5),
    high: at(sorted, 0.75),
    prices: sorted,
  };
}

export interface NotCounted {
  /** Firms that only post a price to start from. */
  from: number;
  /** Firms whose price has the court's fee in it. */
  withCourtFee: number;
  /** Firms that do not say. */
  notSaid: number;
}

export function notCounted(kind: PostedKind): NotCounted {
  const prices = ofKind(kind);
  const size = (list: readonly Price[]) => new Set(list.map((price) => price.firm)).size;
  const fixed = WITH_FILING.has(kind) ? prices.filter((price) => price.form !== "from") : [];
  return {
    from: size(prices.filter((price) => price.form === "from")),
    withCourtFee: size(fixed.filter((price) => price.courtFee === "included")),
    notSaid: size(fixed.filter((price) => price.courtFee === "not said")),
  };
}

export interface PriceStep {
  firms: number;
  /** Firms that ask the same for both. */
  same: number;
  /** What the others ask on top: the least, the middle of all firms, the most. */
  least: number;
  middle: number;
  most: number;
}

/** What a firm asks on top of its own price for the plainer case, over the firms that post both. */
function step(plain: string, more: string): PriceStep {
  const fixed = PRICES.filter((price) => price.form !== "from");
  const gaps = new Map<number, number[]>();
  for (const one of fixed.filter((price) => price.kind === plain)) {
    for (const other of fixed) {
      if (other.kind !== more || other.firm !== one.firm || other.state !== one.state || other.courtFee !== one.courtFee) continue;
      gaps.set(one.firm, [...(gaps.get(one.firm) ?? []), middleOf(other) - middleOf(one)]);
    }
  }
  const perFirm = [...gaps.values()].map((all) => all.reduce((sum, gap) => sum + gap, 0) / all.length).sort((a, b) => a - b);
  const raised = perFirm.filter((gap) => gap !== 0);
  return {
    firms: perFirm.length,
    same: perFirm.length - raised.length,
    least: raised[0]!,
    middle: at(perFirm, 0.5),
    most: raised[raised.length - 1]!,
  };
}

export const coupleStep = (): PriceStep => step("ch7", "ch7-couple");
export const childrenStep = (): PriceStep => step("divorce-uncontested", "divorce-uncontested-kids");
export const willCoupleStep = (): PriceStep => step("will-package", "will-package-couple");
export const trustCoupleStep = (): PriceStep => step("trust", "trust-couple");

/** In how many of the prices for a first DUI a trial or the license hearing is. */
export function duiTerms() {
  const prices = ofKind("dui-first").filter(counted);
  const trial = (word: string) => prices.filter((price) => price.trial === word).length;
  return {
    firms: prices.length,
    trialExtra: trial("extra"),
    trialIncluded: trial("included"),
    trialNotSaid: trial("not said"),
    licenseHearing: prices.filter((price) => price.licenseHearing).length,
  };
}

/** How many of the living trust packages for one person name each paper. */
export function trustHolds() {
  const prices = ofKind("trust").filter(counted);
  return {
    firms: prices.length,
    will: prices.filter((price) => price.will).length,
    powers: prices.filter((price) => price.powers).length,
    deed: prices.filter((price) => price.deed).length,
  };
}
