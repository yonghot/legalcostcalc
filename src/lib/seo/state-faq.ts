/**
 * lib/seo/state-faq.ts — CODE-05 (부속W): per-entity FAQ answers.
 *
 * WHY THIS EXISTS
 * The five programmatic FAQ answers on /[state]/[slug] used to restate figures
 * the page had already shown three times each — the cost band, the hourly band,
 * the duration and the fee list all appear in the answer block, the tier cards
 * and the cost-details section before the FAQ repeats them. Restating a point in
 * new words is the exact pattern AdSense's "low value content" verdict
 * describes, and a 5-gram measurement of the built HTML confirmed it: those five
 * answers were among the largest identical blocks shared between
 * /california/divorce-cost and /texas/divorce-cost.
 *
 * The questions stay — they are the phrasings people actually search — but each
 * answer now carries information that appears nowhere else on the page, and
 * picks its SHAPE from where this state's own numbers fall (its rank, its
 * position against the tier midpoint, how its rank moves across tiers, what
 * share of the median the itemised non-attorney fees represent). Two sibling
 * pages therefore give structurally different answers to the same question.
 *
 * Every figure is arithmetic over rows that already carry `sources[]`. Nothing
 * is entered here.
 *
 * UPL guard (CLAUDE.md): descriptive statistics about published fee ranges. No
 * recommendation, no outcome prediction, no application of law to a situation.
 */

import { ALL_STATES_AND_DC } from "@/lib/constants/states";
import { casePhrase, perCase } from "@/lib/constants/case-words";
import { aOrAn, formatCurrency } from "@/lib/utils/format";
import { divorceTiming, durationFaqCaveat } from "@/lib/constants/divorce-timing";
import { durationBasis, ordinal, type StateCostContext } from "@/lib/seo/state-context";
import type { FaqLink } from "@/lib/types/category";

const usd = (value: number) => formatCurrency(Math.round(value));

const stateTally = (n: number) => (n === 0 ? "no state" : `${n} ${n === 1 ? "state" : "states"}`);

export interface FaqEntry {
  question: string;
  answer: string;
  link?: FaqLink;
}

/** Matters where a visitor asks what the lawyer wants up front, which no figure here answers. */
const PAID_UP_FRONT = new Set(["dui", "divorce", "criminal-defense"]);

/**
 * Sums the dollar ranges embedded in the seed's `common_fees` strings, e.g.
 * "Court filing fee ($100-$400)". Returns null when a string carries no
 * parseable amount, so the caller falls back to naming the fees rather than
 * printing a total that was never in the data.
 */
export function sumFeeRanges(fees: readonly string[]): { low: number; high: number } | null {
  let low = 0;
  let high = 0;
  let matched = 0;
  for (const fee of fees) {
    const amounts = [...fee.matchAll(/\$([\d,]+)/g)].map((m) => Number(m[1]!.replace(/,/g, "")));
    if (amounts.length === 0) continue;
    matched += 1;
    low += amounts[0]!;
    high += amounts[amounts.length - 1]!;
  }
  if (matched === 0 || high <= 0) return null;
  return { low, high };
}

/**
 * Builds the per-state answers. `ctx` carries the ranked comparison and the
 * page's own rows; `matterLabel` is the human label for the matter type.
 */
export function buildStateFaq(ctx: StateCostContext, matterLabel: string): FaqEntry[] {
  const { stateName } = ctx;
  const simple = ctx.tiers.simple;
  const moderate = ctx.tiers.moderate;
  const complex = ctx.tiers.complex;
  if (!moderate) return [];

  const { estimate, isTotal, noun, median } = ctx.basis;
  const inCase = {
    simple: casePhrase(ctx.categorySlug, "simple"),
    moderate: casePhrase(ctx.categorySlug, "moderate"),
    complex: casePhrase(ctx.categorySlug, "complex"),
  };
  const entries: FaqEntry[] = [];

  /* 1 — the headline number, placed in the table rather than merely repeated. */
  entries.push({
    question: `How much does ${aOrAn(matterLabel)} ${matterLabel} cost in ${stateName}?`,
    answer:
      ctx.direction === "at"
        ? `The median ${estimate} is ${usd(moderate.median)} ${inCase.moderate}, inside ${usd(
            moderate.low,
          )}–${usd(moderate.high)}. That is within a percent of the ${usd(
            ctx.peerMedian,
          )} midpoint of ${ALL_STATES_AND_DC}, and ranks ${stateName} ${ordinal(ctx.rank)}.`
        : ctx.direction === "above"
          ? `The median ${estimate} is ${usd(moderate.median)} ${inCase.moderate}, inside ${usd(
              moderate.low,
            )}–${usd(moderate.high)}. That is ${usd(
              Math.abs(ctx.dollarsFromPeerMedian),
            )} above the ${usd(ctx.peerMedian)} midpoint of ${ALL_STATES_AND_DC}, and ranks ${stateName} ${ordinal(ctx.rank)}, with ${stateTally(
              ctx.statesHigher,
            )} above it.`
          : `The median ${estimate} is ${usd(moderate.median)} ${inCase.moderate}, inside ${usd(
              moderate.low,
            )}–${usd(moderate.high)}. That is ${usd(
              Math.abs(ctx.dollarsFromPeerMedian),
            )} below the ${usd(ctx.peerMedian)} midpoint of ${ALL_STATES_AND_DC}, ranking ${stateName} ${ordinal(ctx.rank)} with ${stateTally(
              ctx.statesLower,
            )} below it.`,
  });

  /* 2 — the rate, with the rank it holds against the total's rank. */
  if (moderate.hourlyMedian && ctx.hourlyRank !== null) {
    const rateSpread =
      simple?.hourlyMedian && complex?.hourlyMedian
        ? ` Across the three cases the median rate is ${perCase(ctx.categorySlug, {
            simple: usd(simple.hourlyMedian),
            moderate: usd(moderate.hourlyMedian),
            complex: usd(complex.hourlyMedian),
          })}.`
        : "";
    const upFront = PAID_UP_FRONT.has(ctx.categorySlug);
    const tail = `${rateSpread}${
      upFront ? " The dollar totals on this page are whole-case estimates. We have no figure for what a lawyer asks for up front." : ""
    }`;
    entries.push({
      question: `How much does ${aOrAn(ctx.lawyerLabel)} ${ctx.lawyerLabel} lawyer charge per hour in ${stateName}?`,
      link: upFront ? { href: "/how-legal-fees-work#retainers", label: "Where an upfront payment goes" } : undefined,
      answer:
        ctx.rankGap !== null && Math.abs(ctx.rankGap) >= 6
          ? `The estimated rate is ${usd(moderate.hourlyLow ?? 0)}–${usd(
              moderate.hourlyHigh ?? 0,
            )} an hour ${inCase.moderate}, with a median of ${usd(moderate.hourlyMedian)}, which ranks ${stateName} ${ordinal(
              ctx.hourlyRank,
            )} of ${ctx.ratedOutOf} on rate against ${ordinal(
              ctx.rank,
            )} on ${isTotal ? "total cost" : `the ${noun}`}. The two rankings are ${Math.abs(ctx.rankGap)} places apart.${tail}`
          : `The estimated rate is ${usd(moderate.hourlyLow ?? 0)}–${usd(
              moderate.hourlyHigh ?? 0,
            )} an hour ${inCase.moderate}, with a median of ${usd(moderate.hourlyMedian)}, ${ordinal(ctx.hourlyRank)} of ${
              ctx.ratedOutOf
            }. If the whole ${usd(moderate.median)} ${median} were lawyer time at that median rate, it would be about ${
              moderate.hours ?? 0
            } hours.${tail}`,
    });
  }

  /* 3 — duration, expressed as money per month rather than repeated as a span. */
  const timing = divorceTiming(ctx.stateCode, ctx.categorySlug);
  if (timing?.minimum) {
    entries.push({
      question: `How long does ${aOrAn(matterLabel)} ${matterLabel} take in ${stateName}?`,
      answer: timing.faq,
    });
  } else if (moderate.duration) {
    const caveat = durationFaqCaveat(ctx.stateCode, ctx.categorySlug);
    const perMonth =
      moderate.durationMonths && moderate.durationMonths > 0
        ? Math.round(moderate.median / moderate.durationMonths)
        : null;
    const nationalNote = `${
      simple?.duration ? "national figures" : "a national figure"
    } for this matter and complexity, not specific to ${stateName}`;
    const complexClause =
      complex?.duration && complex.durationMonths
        ? ` The assumed time ${inCase.complex} is ${complex.duration}, and at ${usd(
            complex.median,
          )} that works out to about ${usd(
            complex.median / complex.durationMonths,
          )} a month at ${durationBasis(complex, "that range")}.`
        : "";
    entries.push({
      question: `How long does ${aOrAn(matterLabel)} ${matterLabel} take in ${stateName}?`,
      answer: perMonth
        ? `The estimate assumes ${moderate.duration} ${inCase.moderate}${
            simple?.duration ? `, and ${simple.duration} ${inCase.simple}` : ""
          } — ${nationalNote}. At ${durationBasis(moderate)}, the ${usd(moderate.median)} ${median} is roughly ${usd(
            perMonth,
          )} a month of elapsed time.${complexClause}${caveat}`
        : `The estimate assumes ${moderate.duration} ${inCase.moderate}${
            simple?.duration ? `, and ${simple.duration} ${inCase.simple}` : ""
          } — ${nationalNote}.${complexClause}${caveat}`,
    });
  }

  /* 4 — deliberately absent. The itemised fee lines are listed once, in the
     cost-details section, and sized against this state's median once, in the
     worked example. A fourth restatement here is what made the old FAQ the
     largest identical block two sibling pages shared. */

  /* 5 — complexity, answered with the state's rank at each tier. */
  if (simple && complex && simple.rank && complex.rank) {
    const shift = ctx.tierRankShift ?? 0;
    const spread = ctx.tierRankSpread ?? 0;
    const medians = perCase(ctx.categorySlug, {
      simple: usd(simple.median),
      moderate: usd(moderate.median),
      complex: usd(complex.median),
    });
    entries.push({
      question: `Does the cost of ${aOrAn(matterLabel)} ${matterLabel} vary by complexity in ${stateName}?`,
      answer:
        shift >= 4
          ? `${stateName} has ${median}s of ${medians}, and its rank moves from ${ordinal(simple.rank)} of ${ctx.rankedOutOf} up to ${ordinal(complex.rank)}.`
          : shift <= -4
            ? `The three ${median}s are ${medians}, and the rank falls from ${ordinal(simple.rank)} of ${ctx.rankedOutOf} for the first to ${ordinal(
                complex.rank,
              )} for the last.`
            : `Yes: the ${median} is ${medians}, so the last is ${ctx.costMultiple ?? 0} times the first. The rank across the three is ${ordinal(
                simple.rank,
              )}, ${ordinal(moderate.rank ?? ctx.rank)} and ${ordinal(complex.rank)} of ${ctx.rankedOutOf}, ${
                spread === 0 ? "the same rank for all three" : `a spread of ${spread} ${spread === 1 ? "place" : "places"}`
              }.`,
    });
  }

  return entries;
}
