import type { HousePath, LimitPeriod, SmallEstateChoice } from "@/lib/types/small-estate";

export const MAX_ESTATE = 100_000_000;
const DAY_MS = 86_400_000;

export interface EstateEntries {
  value: number;
  /** yyyy-mm-dd */
  death: string;
  house: boolean;
  will: boolean;
  spouse: boolean;
}

/**
 * will, house: the route is closed with one. no-figure: no limit is confirmed, or none for a death that early.
 * over: above the limit. waiting: the wait is not over. fits: none of these.
 */
export type EstateVerdict = "will" | "house" | "no-figure" | "over" | "waiting" | "fits";

export interface EstateCheck {
  state: string;
  entries: EstateEntries;
  verdict: EstateVerdict;
  /** Null: no dollar limit, or no figure. */
  limit: number | null;
  /** How far the value is from the limit. */
  gap: number;
  /** The limit does not apply because the death is long enough ago. */
  free: boolean;
  house: HousePath;
  /** The last day of the wait; null when the law sets none or none is confirmed. */
  waitEnds: string | null;
  daysLeft: number;
  /** The period the limit comes from, or the first one when the death came before it. */
  period: LimitPeriod | null;
  /** The limit for that date of death is not out yet; the last one known is used. */
  lastKnown: boolean;
  /** The death came before the day the limit took effect, and the value is over the limit before it. */
  beforeChange: boolean;
}

const utc = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

export const addDays = (iso: string, days: number): string => new Date(utc(iso) + days * DAY_MS).toISOString().slice(0, 10);

export const addYears = (iso: string, years: number): string => {
  const day = new Date(utc(iso));
  day.setUTCFullYear(day.getUTCFullYear() + years);
  return day.toISOString().slice(0, 10);
};

export const daysBetween = (from: string, to: string): number => Math.round((utc(to) - utc(from)) / DAY_MS);

/** The visitor's own day, not the one in Greenwich. */
export const localDay = (now: Date): string =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

/** A date as the date box gives it, not in the future and not before 1900. */
export const isDeathDate = (text: string, today: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) && Number.isFinite(utc(text)) && addDays(text, 0) === text && text >= "1900-01-01" && text <= today;

const covers = (period: LimitPeriod, day: string) => (period.from ?? "") <= day && (period.to === null || day <= period.to);

export function checkEstate(rule: SmallEstateChoice, entries: EstateEntries, today: string): EstateCheck {
  const { value, death, house, will, spouse } = entries;
  const housePath = (will && rule.houseWithWill) || rule.house;
  const free = rule.freeAfter !== null && addYears(death, rule.freeAfter) < today;
  const first = rule.periods[0] ?? null;
  const last = rule.periods[rule.periods.length - 1] ?? null;
  const lastKnown = last !== null && last.to !== null && death > last.to;
  const period = lastKnown ? last : (rule.periods.find((p) => covers(p, death)) ?? first);
  const unknown = !rule.confirmed || (period !== null && !lastKnown && !covers(period, death));
  const own = (spouse && rule.spouse?.limit) || (!house && rule.noHouse) || (period ? period.limit : rule.limit);
  const limit = unknown || free ? null : own;
  const gap = limit === null ? 0 : Math.round(Math.abs(limit - value) * 100) / 100;
  const waitEnds = rule.wait ? addDays(death, rule.wait) : null;
  const daysLeft = waitEnds ? Math.max(0, daysBetween(today, waitEnds)) : 0;

  const verdict: EstateVerdict =
    will && rule.will === "none"
      ? "will"
      : house && housePath === "barred"
        ? "house"
        : unknown && !free
          ? "no-figure"
          : limit !== null && value > limit
            ? "over"
            : waitEnds && today <= waitEnds
              ? "waiting"
              : "fits";

  return {
    state: rule.state,
    entries,
    verdict,
    limit,
    gap,
    free,
    house: housePath,
    waitEnds,
    daysLeft,
    period,
    lastKnown: lastKnown && !free,
    beforeChange: rule.since !== null && death < rule.since.day && !free && value > (rule.since.was ?? 0),
  };
}
