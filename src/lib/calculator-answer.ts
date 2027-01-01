import type { FilingFee } from "@/lib/services/official-facts-service";
import type { CostPair } from "@/lib/types/cost-pair";
import type { PostedFees } from "@/lib/types/posted-fees";
import { joinList } from "@/lib/utils/format";
import { readTypedNumber } from "@/lib/utils/settlement-estimator";
import { EXAMPLE_HOURS, hoursInQuote, MAX_HOURS, MAX_RATE, timeCost } from "@/lib/utils/time-cost";

export type CalcMode = "hours" | "quote";
export type EntryBox = "hours" | "rate" | "quote";

export const MAX_QUOTE = MAX_HOURS * MAX_RATE;
/** Personal injury is not billed by the hour. */
export const isHourly = (category: string): boolean => category !== "personal-injury";
const ONE_PRICE: ReadonlySet<string> = new Set(["bankruptcy", "dui", "estate-planning"]);
/** Where lawyers ask one price for the case. */
export const startMode = (category: string): CalcMode => (ONE_PRICE.has(category) ? "quote" : "hours");

export interface Entries {
  mode: CalcMode;
  hours: string;
  /** null until the visitor types one: the state's average holds. */
  rate: string | null;
  quote: string;
  /** Id of the filing fee, or of the kind of papers, chosen where there is more than one. */
  filing: string;
}

export interface EntryProblem {
  box: EntryBox;
  reason: "missing" | "invalid";
}

export interface Answer {
  category: string;
  stateCode: string;
  mode: CalcMode;
  /** For a quote: the state's average. */
  rate: number;
  ownRate: boolean;
  hours: number;
  quote: number;
  fee: FilingFee | null;
  feeNote: string | null;
  /** What law firms post as a flat fee for the same filing. */
  posted: PostedFees | null;
}

export const postedFor = (pair: CostPair, filing: string): PostedFees | null =>
  pair.posted[filing] ?? Object.values(pair.posted)[0] ?? null;

/** The kinds of papers a flat fee can be for. */
export const papersOf = (pair: CostPair | null): { id: string; label: string }[] =>
  Object.entries(pair?.posted ?? {}).flatMap(([id, { pick }]) => (pick ? [{ id, label: pick }] : []));

function readEntry(box: EntryBox, text: string, max: number): number | EntryProblem {
  if (text.replace(/[\s$,]/g, "") === "") return { box, reason: "missing" };
  const value = readTypedNumber(text);
  return value > 0 && value <= max ? value : { box, reason: "invalid" };
}

export function entryProblem(entries: Entries): EntryProblem | null {
  const read =
    entries.mode === "quote"
      ? [readEntry("quote", entries.quote, MAX_QUOTE)]
      : [
          readEntry("hours", entries.hours, MAX_HOURS),
          ...(entries.rate === null ? [] : [readEntry("rate", entries.rate, MAX_RATE)]),
        ];
  return read.find((r): r is EntryProblem => typeof r !== "number") ?? null;
}

export function buildAnswer(pair: CostPair, entries: Entries): Answer | null {
  if (entryProblem(entries)) return null;
  const quoted = entries.mode === "quote";
  const ownRate = !quoted && entries.rate !== null;
  const rate = ownRate ? readTypedNumber(entries.rate!) : pair.rate;
  if (!rate) return null;
  const quote = quoted ? readTypedNumber(entries.quote) : 0;
  const fee = pair.fees.find((fee) => fee.id === entries.filing) ?? pair.fees[0] ?? null;
  return {
    category: pair.category,
    stateCode: pair.stateCode,
    mode: entries.mode,
    rate,
    ownRate,
    hours: quoted ? hoursInQuote(quote, rate) : readTypedNumber(entries.hours),
    quote,
    fee,
    feeNote: pair.feeNote,
    posted: postedFor(pair, fee?.id ?? entries.filing),
  };
}

export function exampleAnswer(pair: CostPair, filing = ""): Answer | null {
  const posted = startMode(pair.category) === "quote" ? postedFor(pair, filing) : null;
  return posted
    ? buildAnswer(pair, { mode: "quote", hours: "", rate: null, quote: String(posted.middle), filing })
    : buildAnswer(pair, { mode: "hours", hours: String(EXAMPLE_HOURS), rate: null, quote: "", filing });
}

/** Where a fee stands among the posted ones. */
export function amongPosted(quote: number, { firms, name, prices }: PostedFees): string {
  const lower = prices.filter((price) => price < quote).length;
  const same = prices.filter((price) => price === quote).length;
  const counts = ([[lower, "lower"], [same, "the same"], [firms - lower - same, "higher"]] as const)
    .filter(([count]) => count > 0);
  if (counts.length === 1) return `All ${firms} ${name} we read are ${counts[0]![1]}.`;
  return `Of the ${firms} ${name} we read, ${joinList(counts.map(([count, word]) => `${count} ${count === 1 ? "is" : "are"} ${word}`))}.`;
}

export const totalOf = (answer: Answer): number =>
  answer.mode === "quote" ? answer.quote + (answer.fee?.amount ?? 0) : timeCost(answer.hours, answer.rate, answer.fee?.amount).total;

/** Cents only where there are some: a typed rate may have them. */
export const money = (amount: number): string =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);

export const hoursText = (hours: number): string => `${hours.toLocaleString("en-US")} ${hours === 1 ? "hour" : "hours"}`;
