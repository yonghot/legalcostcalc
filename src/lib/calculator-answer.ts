import type { FilingFee } from "@/lib/services/official-facts-service";
import type { CostPair } from "@/lib/types/cost-pair";
import { readTypedNumber } from "@/lib/utils/settlement-estimator";
import { EXAMPLE_HOURS, hoursInQuote, MAX_HOURS, MAX_RATE, timeCost } from "@/lib/utils/time-cost";

export type CalcMode = "hours" | "quote";
export type EntryBox = "hours" | "rate" | "quote";

export const MAX_QUOTE = MAX_HOURS * MAX_RATE;
/** Personal injury is not billed by the hour. */
export const isHourly = (category: string): boolean => category !== "personal-injury";

export interface Entries {
  mode: CalcMode;
  hours: string;
  /** null until the visitor types one: the state's average holds. */
  rate: string | null;
  quote: string;
  /** Id of the filing fee chosen where there is more than one. */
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
}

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
  return {
    category: pair.category,
    stateCode: pair.stateCode,
    mode: entries.mode,
    rate,
    ownRate,
    hours: quoted ? hoursInQuote(quote, rate) : readTypedNumber(entries.hours),
    quote,
    fee: pair.fees.find((fee) => fee.id === entries.filing) ?? pair.fees[0] ?? null,
    feeNote: pair.feeNote,
  };
}

export const exampleAnswer = (pair: CostPair): Answer | null =>
  buildAnswer(pair, { mode: "hours", hours: String(EXAMPLE_HOURS), rate: null, quote: "", filing: "" });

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
