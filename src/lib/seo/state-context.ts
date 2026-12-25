/**
 * lib/seo/state-context.ts — CODE-05 (부속W): per-entity analysis facts.
 *
 * WHY THIS EXISTS
 * A live measurement found this domain's sibling pages 85.2% identical by
 * 5-gram overlap (e.g. /california/divorce-cost vs /texas/divorce-cost) at
 * ~830 body words — the worst of the ten sites on both axes. AdSense rejected
 * every folder-1 domain as "low value content", citing minimum-content and
 * unique-content guidelines. Word count was never the real problem: the prose
 * was a template whose only varying part was the state name and a few figures.
 *
 * The first pass of this module took the measured overlap from 85.2% to 73.8%.
 * That was not enough, and re-measuring showed exactly why: the facts it
 * computed (quartile, spread, complexity multiple, implied hours) put most
 * sibling states in the SAME bucket, so both pages selected the same sentence
 * shape and differed only in the numbers inside it. Two specific dead ends are
 * worth recording so they are not re-attempted:
 *
 *   - Ratio facts are useless on this dataset. Within a category the low /
 *     median / high figures scale almost uniformly across states, so the
 *     low-to-high spread is 111-112% of the median in EVERY state. A sentence
 *     keyed on that ratio is a constant.
 *   - The complex-to-simple cost multiple is 6.4x-8.8x everywhere, so a
 *     three-bucket test on it also collapses to one bucket for nearly all
 *     states.
 *
 * What genuinely varies, verified against the seed before being written:
 *   - Rank among peers, and — separately — rank by hourly rate. These diverge
 *     per state (NY is 12th by total but 4th by rate), which is itself a fact.
 *   - Rank measured at EACH complexity tier. California is 1st at the simple
 *     tier and 13th at the complex tier; Texas moves the other way, 25th to
 *     10th. That trajectory is the single strongest differentiator available.
 *   - The names of the states immediately above and below in the table, and
 *     the names of the states clustered within a few percent.
 *   - Implied billable hours per tier, because hourly rates move independently
 *     of totals — so the hours-vs-rate decomposition of the complexity step
 *     differs state by state.
 *   - Whether adjacent tiers' cost bands overlap, which is a yes/no structural
 *     fact that differs between siblings.
 *   - Where this matter type sits among the eight tracked in the same state,
 *     and how consistent the state's ranking is across those eight.
 *
 * Every value below is arithmetic over fields that already carry `sources[]`
 * in the seed dataset (cost_low/median/high, hourly_rate_*, typical_duration).
 * No new data is entered here.
 *
 * DELIBERATELY NOT USED: `median_household_income` and `population` exist in
 * states.json but carry no source citation, and CODE-05 acceptance requires
 * every displayed figure to be sourced. An affordability ratio would have been
 * a strong differentiator; it is omitted rather than shipped unsourced.
 *
 * UPL guard (CLAUDE.md, 부속G): these are descriptive statistics about
 * published fee ranges. Nothing here recommends an action, predicts an
 * outcome, or applies law to a situation.
 */

import { ALL_STATES_AND_DC, STATES, STATE_MAP } from "@/lib/constants/states";
import { CATEGORIES } from "@/lib/constants/categories";
import {
  getCategoryTierFigures,
  getCostByComplexity,
  getModerateMedianCost,
  getTierFigures,
  type SeedTierFigures,
} from "@/lib/page-index";
import { CASE_EXPENSE_MATTERS, figureBasis, type FigureBasis } from "@/lib/constants/matter-basis";
import { aOrAn, formatCurrency, joinList, lowerKeepAcronyms, oneDecimal, percentDiff } from "@/lib/utils/format";
import { median } from "@/lib/utils/median";

type Complexity = "simple" | "moderate" | "complex";

const TIERS: Complexity[] = ["simple", "moderate", "complex"];

const STATE_CODES = STATES.map((state) => state.code);

/** A named peer state and its median at whichever tier is under discussion. */
export interface PeerState {
  name: string;
  median: number;
}

/** One complexity tier's figures plus the arithmetic derived from them. */
export interface TierFacts {
  complexity: Complexity;
  low: number;
  median: number;
  high: number;
  /** high - low, in dollars — the absolute width of the quoted band. */
  bandWidth: number;
  hourlyLow: number | null;
  hourlyMedian: number | null;
  hourlyHigh: number | null;
  /** median / hourlyMedian, rounded — implied billable hours at this tier. */
  hours: number | null;
  /** Rank among the states at THIS tier (1 = highest median). */
  rank: number | null;
  /** Median of the peer medians at THIS tier. */
  peerMedian: number;
  /** Nearest strictly higher and strictly lower medians at THIS tier, and the states level with this one. */
  neighborAbove: PeerState | null;
  neighborBelow: PeerState | null;
  tiedStates: string[];
  /** Two rows either side of this state at THIS tier, for a compact table. */
  window: { rank: number; name: string; median: number; isSelf: boolean }[];
  /** Peer states within 3% of this tier's median. */
  clusterCount: number;
  duration: string | null;
  /** Midpoint of the recorded duration in months, parsed from `duration`. */
  durationMonths: number | null;
}

/** How this state's cost sits relative to every other state. */
export interface StateCostContext {
  stateName: string;
  stateCode: string;
  categorySlug: string;
  /** What this matter type's dollar figures cover: a total, the attorney's fee alone, or case expenses alone. */
  basis: FigureBasis;
  /** Reads before "lawyer" for this matter type. */
  lawyerLabel: string;
  /** 1 + the number of states with a strictly higher median; tied states share a rank. */
  rank: number;
  /** States recording a strictly higher / strictly lower median. */
  statesHigher: number;
  statesLower: number;
  /** How many states back the ranking (the honest denominator). */
  rankedOutOf: number;
  /** Median of the moderate-complexity medians across the states. */
  peerMedian: number;
  /** Signed percent difference vs peerMedian, rounded. */
  vsPeerPercent: number;
  direction: "above" | "below" | "at";
  /** own median - peerMedian, in dollars. */
  dollarsFromPeerMedian: number;
  /** Quartile of the peer distribution (1 = lowest-cost 25%); 1 and 4 only when every state tied with this one is inside that quarter. */
  quartile: 1 | 2 | 3 | 4;
  /** The tied states sit on both sides of a quarter boundary, so no sentence may place this state inside or outside that quarter. */
  straddlesQuarter: boolean;
  /** Nearest strictly higher and strictly lower medians, and the states level with this one. */
  neighborAbove: PeerState | null;
  neighborBelow: PeerState | null;
  tiedStates: string[];
  /** Every state at the nearest higher and at the nearest lower median. */
  levelAbove: string[];
  levelBelow: string[];
  /** Peer states whose moderate median is within 3% of this one's. */
  clusterPeers: string[];
  /** Peers within 3%: up = strictly above this median, down = at or below it. */
  clusterReach: { up: number; down: number };
  /** Dollar distance from this median to the farthest peer within 3%. */
  clusterSpan: number;
  /** Rank by moderate-tier median hourly rate (1 = highest rate). */
  hourlyRank: number | null;
  /** States with a moderate-tier hourly rate: the denominator of hourlyRank and hoursRank. */
  ratedOutOf: number;
  /** costRank - hourlyRank. Positive: rate ranks higher than the total does. */
  rankGap: number | null;
  /** Median implied hours across peer states at the moderate tier. */
  peerMedianHours: number | null;
  /** Median of the peers' moderate-tier median hourly rates. */
  peerMedianRate: number | null;
  /** Median band width (high - low) across peer states, in dollars. */
  peerMedianBandWidth: number;
  /** Facts for each tier that exists, keyed by complexity. */
  tiers: Partial<Record<Complexity, TierFacts>>;
  /** simpleRank - complexRank. Positive: the state climbs as complexity rises. */
  tierRankShift: number | null;
  /** Highest minus lowest of the state's ranks at the three tiers. */
  tierRankSpread: number | null;
  /** complexHours / simpleHours, 1 decimal. */
  hoursMultiple: number | null;
  /** complexHourlyMedian / simpleHourlyMedian, 2 decimals. */
  rateMultiple: number | null;
  /** complexMedian / simpleMedian, 1 decimal. */
  costMultiple: number | null;
  /** true when the simple tier's high reaches the moderate tier's low. */
  overlapSimpleModerate: boolean | null;
  /** true when the moderate tier's high reaches the complex tier's low. */
  overlapModerateComplex: boolean | null;
  /** Rank of this matter type among the tracked matter types in this state. */
  categoryRankInState: number;
  categoryHigherInState: number;
  categoryLowerInState: number;
  categoryCountInState: number;
  /** The matter type ranked directly above this one in the same state. */
  categoryAbove: string | null;
  /** The matter type ranked directly below this one in the same state. */
  categoryBelow: string | null;
  /** The matter type with the largest median in this state, and that median. */
  topCategory: { name: string; median: number } | null;
  /** The matter type where this state ranks nearest the top of the table. */
  strongestCategoryRank: { name: string; rank: number; of: number; isSelf: boolean } | null;
  /** The matter type where this state ranks nearest the bottom. */
  weakestCategoryRank: { name: string; rank: number; of: number; isSelf: boolean } | null;
  /** Nearest strictly higher and strictly lower rates in the HOURLY-RATE ranking. */
  hourlyNeighborAbove: { name: string; rate: number; median: number } | null;
  hourlyNeighborBelow: { name: string; rate: number; median: number } | null;
  /** Every state at the nearest higher and at the nearest lower rate. */
  hourlyLevelAbove: string[];
  hourlyLevelBelow: string[];
  /** Other tracked states recording the identical median hourly rate. */
  sameRateStates: string[];
  /** The subset of sameRateStates that also record this state's moderate median. */
  sameRateSameTotal: string[];
  /** Rank by implied hours, rounded as printed, and how many other states share that number. */
  hoursRank: number | null;
  hoursTied: number;
  /** Where the state falls in the peer distribution, 0-100. */
  percentile: number;
  /** The highest- and lowest-recorded rows of this category's table. */
  tableEnds: { top: PeerState; bottom: PeerState } | null;
  /** The five nearest states on each side, plus any level with the fifth. */
  fivePlaces: { up: PeerState[]; down: PeerState[] };
  /** Ranked window in the HOURLY-rate table: two rows either side. */
  rateWindow: { rank: number; name: string; rate: number; isSelf: boolean }[];
  /** max/min of this state's own matter-type medians, and the peer median of it. */
  internalRatio: { own: number; peer: number; largest: string; smallest: string } | null;
  /** How many tracked matter types rank this state in the top / bottom third. */
  matterRankCounts: { top: number; bottom: number; total: number };
  /** How many sources the moderate row cites. */
  sourceCount: number;
  /** The ranked slice of the table around this state, for a compact comparison. */
  peerWindow: { rank: number; name: string; median: number; isSelf: boolean }[];
  /** Every tracked matter type in this state: median, rank, premium vs midpoint. */
  categoryTable: {
    name: string;
    /** Says what the figures cover when they are not total costs. */
    tag: string;
    /** Never ordered against the other matter types. */
    caseExpense: boolean;
    median: number;
    simpleMedian: number | null;
    complexMedian: number | null;
    rank: number | null;
    rankedOutOf: number | null;
    vsMidpointPercent: number | null;
    /** Implied billable hours for this matter in this state. */
    hours: number | null;
    /** The state with the nearest strictly higher median in THIS matter's table. */
    above: string | null;
  }[];
  /** The matter type carrying this state's largest premium over its midpoint. */
  highestPremium: { name: string; percent: number } | null;
  /** The matter type carrying this state's smallest premium (or largest discount). */
  lowestPremium: { name: string; percent: number } | null;
  /** Dollars the median would have to move to change rank by one row. */
  rankSensitivity: { toPassAbove: number | null; toDropBelow: number | null };
  /** Rows a +/-10% revision to this median could cross, upward and downward. */
  rowsWithinTenPercent: { up: number; down: number };
}

/**
 * Midpoint of a recorded duration string such as "3-6 months". Returns null
 * for anything it cannot parse rather than guessing a number — the strings are
 * seed data and a mis-parse would put an invented figure on the page.
 */
function parseDurationMonths(duration: string | null): number | null {
  if (!duration) return null;
  const range = duration.match(/(\d+)\s*[-–]\s*(\d+)\s*month/i);
  if (range) return (Number(range[1]) + Number(range[2])) / 2;
  const single = duration.match(/(\d+)\s*month/i);
  if (single) return Number(single[1]);
  return null;
}

export function ordinal(n: number): string {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** Peer set for a (category, tier): every state with a figure, the same population as the national midpoint. */
function peerFigures(categorySlug: string, complexity: Complexity): SeedTierFigures[] {
  return getCategoryTierFigures(categorySlug, complexity).filter((row) => row.median > 0);
}

interface Standing {
  /** 1 + the number of states recording a strictly higher value; tied states share a rank. */
  rank: number;
  higher: number;
  lower: number;
  of: number;
}

function standingOf(values: { code: string; value: number }[], stateCode: string): Standing | null {
  const own = values.find((row) => row.code === stateCode);
  if (!own) return null;
  const higher = values.filter((row) => row.value > own.value).length;
  const lower = values.filter((row) => row.value < own.value).length;
  return { rank: higher + 1, higher, lower, of: values.length };
}

function standingIn(
  rows: SeedTierFigures[],
  stateCode: string,
  key: "median" | "hourlyMedian",
): Standing | null {
  return standingOf(
    rows
      .map((row) => ({ code: row.stateCode, value: key === "median" ? row.median : row.hourlyMedian ?? 0 }))
      .filter((row) => row.value > 0),
    stateCode,
  );
}

function rankIn(rows: SeedTierFigures[], stateCode: string, key: "median" | "hourlyMedian"): number | null {
  return standingIn(rows, stateCode, key)?.rank ?? null;
}

const stateNameOf = (code: string) => STATE_MAP.get(code)?.name ?? code;

/** A state with the same value is level, never "above" or "below". */
function neighborsOf(
  rows: readonly SeedTierFigures[],
  stateCode: string,
  value: (row: SeedTierFigures) => number,
): {
  above?: SeedTierFigures;
  below?: SeedTierFigures;
  levelAbove: SeedTierFigures[];
  levelBelow: SeedTierFigures[];
  tied: SeedTierFigures[];
} {
  const own = rows.find((row) => row.stateCode === stateCode);
  if (!own) return { levelAbove: [], levelBelow: [], tied: [] };
  const at = value(own);
  const byName = (a: SeedTierFigures, b: SeedTierFigures) => stateNameOf(a.stateCode).localeCompare(stateNameOf(b.stateCode));
  const higher = rows.filter((row) => value(row) > at).sort((a, b) => value(a) - value(b) || byName(a, b));
  const lower = rows.filter((row) => value(row) < at).sort((a, b) => value(b) - value(a) || byName(a, b));
  const levelWithFirst = (list: SeedTierFigures[]) => list.filter((row) => value(row) === value(list[0]!));
  return {
    above: higher[0],
    below: lower[0],
    levelAbove: levelWithFirst(higher),
    levelBelow: levelWithFirst(lower),
    tied: rows.filter((row) => row.stateCode !== stateCode && value(row) === at).sort(byName),
  };
}

function strictRank(rows: { median: number }[], median: number): number {
  return 1 + rows.filter((row) => row.median > median).length;
}

function buildTierFacts(
  stateCode: string,
  categorySlug: string,
  complexity: Complexity,
): TierFacts | null {
  const row = getTierFigures(stateCode, categorySlug, complexity);
  if (!row || row.median <= 0) return null;
  const peers = peerFigures(categorySlug, complexity);
  const descending = [...peers].sort((a, b) => b.median - a.median);
  const selfIndex = descending.findIndex((r) => r.stateCode === stateCode);
  const nameOf = stateNameOf;
  const { above, below, tied } = neighborsOf(peers, stateCode, (r) => r.median);
  return {
    complexity,
    low: row.low,
    median: row.median,
    high: row.high,
    bandWidth: Math.max(0, row.high - row.low),
    hourlyLow: row.hourlyLow,
    hourlyMedian: row.hourlyMedian,
    hourlyHigh: row.hourlyHigh,
    hours: row.hourlyMedian && row.hourlyMedian > 0 ? Math.round(row.median / row.hourlyMedian) : null,
    rank: rankIn(peers, stateCode, "median"),
    peerMedian: median(peers.map((r) => r.median)),
    neighborAbove: above ? { name: nameOf(above.stateCode), median: above.median } : null,
    neighborBelow: below ? { name: nameOf(below.stateCode), median: below.median } : null,
    tiedStates: tied.map((r) => nameOf(r.stateCode)),
    window: descending
      .slice(Math.max(0, selfIndex - 2), selfIndex + 3)
      .map((r) => ({
        rank: strictRank(peers, r.median),
        name: nameOf(r.stateCode),
        median: r.median,
        isSelf: r.stateCode === stateCode,
      })),
    clusterCount: peers.filter(
      (r) => r.stateCode !== stateCode && Math.abs(r.median - row.median) / row.median <= 0.03,
    ).length,
    duration: row.duration,
    durationMonths: parseDurationMonths(row.duration),
  };
}

/**
 * Where this matter type sits among the tracked matter types in the SAME
 * state, and how consistently the state ranks across all of them. Both are
 * per-state facts: two states with similar divorce costs routinely have a
 * different internal ordering and a different rank spread.
 */
function crossCategoryFacts(stateCode: string, categorySlug: string) {
  const ordered = CATEGORIES.map((category) => ({
    slug: category.slug,
    name: category.displayName,
    median: getModerateMedianCost(stateCode, category.slug) ?? 0,
  }))
    .filter((entry) => entry.median > 0)
    .sort((a, b) => b.median - a.median);

  const comparable = ordered.filter((entry) => !CASE_EXPENSE_MATTERS.has(entry.slug));
  const index = comparable.findIndex((entry) => entry.slug === categorySlug);

  const ranks = ordered
    .map((entry) => {
      const standing = standingIn(peerFigures(entry.slug, "moderate"), stateCode, "median");
      return standing === null
        ? null
        : { slug: entry.slug, name: entry.name, rank: standing.rank, of: standing.of, higher: standing.higher, lower: standing.lower };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  const rankOfMatter = (name: string) => ranks.find((r) => r.name === name);
  const ownMedian = comparable[index]?.median ?? 0;
  const matterHigher = comparable.filter((entry) => entry.median > ownMedian).length;
  const matterLower = comparable.filter((entry) => entry.median < ownMedian).length;

  // How far above or below each matter type's OWN national midpoint this state
  // sits. A state is rarely uniformly expensive: the premium it carries differs
  // by practice area, and which areas carry the largest and smallest premium is
  // a per-state fact.
  const premiums = ordered
    .map((entry) => {
      const peers = peerFigures(entry.slug, "moderate");
      const mid = median(peers.map((r) => r.median));
      if (!mid) return null;
      return {
        name: entry.name,
        percent: percentDiff(entry.median, mid),
      };
    })
    .filter((entry): entry is { name: string; percent: number } => entry !== null)
    .sort((a, b) => b.percent - a.percent);

  const sortedRanks = [...ranks]
    .sort((a, b) => a.rank / a.of - b.rank / b.of || a.rank - b.rank)
    .map((r) => ({ name: r.name, rank: r.rank, of: r.of, isSelf: r.slug === categorySlug }));
  const endOfRange = (end: (typeof sortedRanks)[number] | undefined) => {
    if (!end) return null;
    const level = sortedRanks.filter((r) => r.rank === end.rank && r.of === end.of);
    return { ...end, name: joinList(level.map((r) => r.name)), isSelf: level.some((r) => r.isSelf) };
  };

  // How spread out a state's OWN matter types are, against the same spread
  // computed for every other state. A state whose practice areas sit close
  // together prices differently from one where they fan out, and which of the
  // two a state is cannot be read off any single row.
  const ownMedians = comparable.map((entry) => entry.median);
  const ownRatio =
    ownMedians.length > 1 ? Math.max(...ownMedians) / Math.min(...ownMedians) : null;
  const mattersAtMedian = (value: number) =>
    joinList(
      comparable
        .filter((entry) => entry.median === value)
        .map((entry) => `${lowerKeepAcronyms(entry.name)}${figureBasis(entry.slug).tag}`),
    );
  const peerRatios = STATE_CODES.flatMap((code) => {
    const medians = CATEGORIES.filter((c) => !CASE_EXPENSE_MATTERS.has(c.slug))
      .map((c) => getModerateMedianCost(code, c.slug) ?? 0)
      .filter((m) => m > 0);
    if (medians.length < 2) return [];
    return [Math.max(...medians) / Math.min(...medians)];
  });
  const peerRatio = peerRatios.length ? median(peerRatios.map((r) => r * 100)) / 100 : null;

  return {
    categoryTable: ordered.map((entry) => ({
      name: entry.name,
      tag: figureBasis(entry.slug).tag,
      caseExpense: CASE_EXPENSE_MATTERS.has(entry.slug),
      median: entry.median,
      simpleMedian: getCostByComplexity(stateCode, entry.slug, "simple"),
      complexMedian: getCostByComplexity(stateCode, entry.slug, "complex"),
      rank: rankOfMatter(entry.name)?.rank ?? null,
      rankedOutOf: rankOfMatter(entry.name)?.of ?? null,
      vsMidpointPercent: premiums.find((r) => r.name === entry.name)?.percent ?? null,
      hours: (() => {
        const row = getTierFigures(stateCode, entry.slug, "moderate");
        return row?.hourlyMedian && row.hourlyMedian > 0
          ? Math.round(row.median / row.hourlyMedian)
          : null;
      })(),
      above: (() => {
        const { above } = neighborsOf(peerFigures(entry.slug, "moderate"), stateCode, (r) => r.median);
        return above ? stateNameOf(above.stateCode) : null;
      })(),
    })),
    highestPremium: premiums[0] ?? null,
    lowestPremium: premiums.length > 1 ? premiums[premiums.length - 1]! : null,
    internalRatio:
      index >= 0 && ownRatio !== null && peerRatio !== null
        ? {
            own: Math.round(ownRatio * 10) / 10,
            peer: Math.round(peerRatio * 10) / 10,
            largest: mattersAtMedian(Math.max(...ownMedians)),
            smallest: mattersAtMedian(Math.min(...ownMedians)),
          }
        : null,
    matterRankCounts: {
      top: ranks.filter((r) => r.rank * 3 <= r.of).length,
      bottom: ranks.filter((r) => r.rank * 3 > r.of * 2).length,
      total: ranks.length,
    },
    categoryRankInState: index >= 0 ? matterHigher + 1 : 0,
    categoryHigherInState: matterHigher,
    categoryLowerInState: matterLower,
    categoryCountInState: comparable.length,
    categoryAbove: index > 0 ? comparable[index - 1]!.name : null,
    categoryBelow: index >= 0 && index < comparable.length - 1 ? comparable[index + 1]!.name : null,
    topCategory: comparable[0] ? { name: comparable[0].name, median: comparable[0].median } : null,
    strongestCategoryRank: endOfRange(sortedRanks[0]),
    weakestCategoryRank: sortedRanks.length > 1 ? endOfRange(sortedRanks[sortedRanks.length - 1]) : null,
  };
}

/**
 * Builds the per-entity context for a (state, category) pair, or null when the
 * pair has no moderate-complexity row (in which case callers render nothing
 * rather than a sentence with holes in it).
 */
export function buildStateCostContext(
  stateCode: string,
  categorySlug: string,
): StateCostContext | null {
  const stateInfo = STATE_MAP.get(stateCode);
  if (!stateInfo) return null;

  const moderatePeers = peerFigures(categorySlug, "moderate");
  if (moderatePeers.length === 0) return null;

  const own = moderatePeers.find((row) => row.stateCode === stateCode);
  if (!own) return null;

  const tiers: Partial<Record<Complexity, TierFacts>> = {};
  for (const complexity of TIERS) {
    const facts = buildTierFacts(stateCode, categorySlug, complexity);
    if (facts) tiers[complexity] = facts;
  }
  const simple = tiers.simple;
  const moderate = tiers.moderate;
  const complex = tiers.complex;
  if (!moderate) return null;

  const descending = [...moderatePeers].sort((a, b) => b.median - a.median);
  const position = descending.findIndex((row) => row.stateCode === stateCode) + 1;
  const statesHigher = moderatePeers.filter((row) => row.median > own.median).length;
  const statesLower = moderatePeers.filter((row) => row.median < own.median).length;
  const rank = statesHigher + 1;
  const peerMed = median(moderatePeers.map((row) => row.median));

  const vsPeer = peerMed > 0 ? percentDiff(own.median, peerMed) : 0;
  const vsPeerPercent = Math.abs(vsPeer);
  const direction: StateCostContext["direction"] = vsPeer === 0 ? "at" : vsPeer > 0 ? "above" : "below";

  const nameOf = stateNameOf;
  const namesIn = (rows: SeedTierFigures[]) => rows.map((row) => nameOf(row.stateCode));
  const {
    above: aboveRow,
    below: belowRow,
    levelAbove,
    levelBelow,
    tied: tiedRows,
  } = neighborsOf(moderatePeers, stateCode, (row) => row.median);

  const nearestFive = (rows: SeedTierFigures[]) => {
    const distance = (row: SeedTierFigures) => Math.abs(row.median - own.median);
    const reach = rows.map(distance).sort((a, b) => a - b)[Math.min(5, rows.length) - 1] ?? 0;
    return rows
      .filter((row) => distance(row) <= reach)
      .map((row) => ({ name: nameOf(row.stateCode), median: row.median }));
  };
  const fiveUp = nearestFive(descending.filter((row) => row.median > own.median));
  const fiveDown = nearestFive(descending.filter((row) => row.median < own.median));

  const clusterRows = moderatePeers.filter(
    (row) =>
      row.stateCode !== stateCode &&
      own.median > 0 &&
      Math.abs(row.median - own.median) / own.median <= 0.03,
  );
  const clusterPeers = [...clusterRows].sort((a, b) => b.median - a.median).map((row) => nameOf(row.stateCode));
  const clusterReach = {
    up: clusterRows.filter((row) => row.median > own.median).length,
    down: clusterRows.filter((row) => row.median <= own.median).length,
  };
  const clusterSpan = clusterRows.reduce((far, row) => Math.max(far, Math.abs(row.median - own.median)), 0);

  const hourlyRank = rankIn(moderatePeers, stateCode, "hourlyMedian");

  const rated = moderatePeers
    .filter((row) => row.hourlyMedian && row.hourlyMedian > 0)
    .sort((a, b) => b.hourlyMedian! - a.hourlyMedian!);
  const ownRateIndex = rated.findIndex((row) => row.stateCode === stateCode);
  const {
    above: rateAbove,
    below: rateBelow,
    levelAbove: rateLevelAbove,
    levelBelow: rateLevelBelow,
    tied: sameRateRows,
  } = neighborsOf(rated, stateCode, (row) => row.hourlyMedian!);
  const sameRateStates = namesIn(sameRateRows);
  const sameRateSameTotal = sameRateRows.filter((row) => row.median === own.median).map((row) => nameOf(row.stateCode));

  const hoursByState = rated.map((row) => ({
    code: row.stateCode,
    value: Math.round(row.median / row.hourlyMedian!),
  }));
  const peerHours = hoursByState.map((row) => row.value);
  const hoursStanding = standingOf(hoursByState, stateCode);

  const hoursMultiple =
    simple?.hours && complex?.hours && simple.hours > 0
      ? Math.round((complex.hours / simple.hours) * 10) / 10
      : null;
  const rateMultiple =
    simple?.hourlyMedian && complex?.hourlyMedian && simple.hourlyMedian > 0
      ? Math.round((complex.hourlyMedian / simple.hourlyMedian) * 100) / 100
      : null;
  const costMultiple = simple && complex && simple.median > 0 ? oneDecimal(complex.median / simple.median) : null;

  const selfIndex = position - 1;
  const peerWindow = descending
    .slice(Math.max(0, selfIndex - 6), selfIndex + 7)
    .map((row) => ({
      rank: strictRank(moderatePeers, row.median),
      name: nameOf(row.stateCode),
      median: row.median,
      isSelf: row.stateCode === stateCode,
    }));

  const rowsWithinTenPercent = {
    up: moderatePeers.filter(
      (row) => row.median > own.median && row.median <= own.median * 1.1,
    ).length,
    down: moderatePeers.filter(
      (row) => row.median < own.median && row.median >= own.median * 0.9,
    ).length,
  };

  const inTopQuarter = rank * 4 <= moderatePeers.length;
  const inBottomQuarter = rank * 4 > moderatePeers.length * 3;
  const lowerQuartile = (Math.min(3, Math.floor((statesLower / moderatePeers.length) * 4)) + 1) as 1 | 2 | 3 | 4;
  const quartile = lowerQuartile === 1 && !inBottomQuarter ? 2 : lowerQuartile;

  return {
    stateName: stateInfo.name,
    stateCode,
    categorySlug,
    basis: figureBasis(categorySlug),
    lawyerLabel: CATEGORIES.find((category) => category.slug === categorySlug)!.lawyerLabel,
    rank,
    statesHigher,
    statesLower,
    rankedOutOf: moderatePeers.length,
    peerMedian: peerMed,
    vsPeerPercent,
    direction,
    dollarsFromPeerMedian: own.median - peerMed,
    quartile,
    straddlesQuarter: quartile !== lowerQuartile || (inTopQuarter && quartile !== 4),
    neighborAbove: aboveRow ? { name: nameOf(aboveRow.stateCode), median: aboveRow.median } : null,
    neighborBelow: belowRow ? { name: nameOf(belowRow.stateCode), median: belowRow.median } : null,
    tiedStates: namesIn(tiedRows),
    levelAbove: namesIn(levelAbove),
    levelBelow: namesIn(levelBelow),
    clusterPeers,
    clusterReach,
    clusterSpan,
    hourlyRank,
    ratedOutOf: rated.length,
    rankGap: hourlyRank === null ? null : rank - hourlyRank,
    peerMedianHours: peerHours.length ? median(peerHours) : null,
    peerMedianRate: rated.length ? median(rated.map((row) => row.hourlyMedian!)) : null,
    peerMedianBandWidth: median(moderatePeers.map((row) => Math.max(0, row.high - row.low))),
    tiers,
    tierRankShift:
      simple?.rank && complex?.rank ? simple.rank - complex.rank : null,
    tierRankSpread:
      simple?.rank && moderate.rank && complex?.rank
        ? Math.max(simple.rank, moderate.rank, complex.rank) - Math.min(simple.rank, moderate.rank, complex.rank)
        : null,
    hoursMultiple,
    rateMultiple,
    costMultiple,
    overlapSimpleModerate: simple && moderate ? simple.high >= moderate.low : null,
    overlapModerateComplex: moderate && complex ? moderate.high >= complex.low : null,
    sourceCount: own.sourceCount,
    hourlyNeighborAbove: rateAbove
      ? { name: nameOf(rateAbove.stateCode), rate: rateAbove.hourlyMedian!, median: rateAbove.median }
      : null,
    hourlyNeighborBelow: rateBelow
      ? { name: nameOf(rateBelow.stateCode), rate: rateBelow.hourlyMedian!, median: rateBelow.median }
      : null,
    hourlyLevelAbove: namesIn(rateLevelAbove),
    hourlyLevelBelow: namesIn(rateLevelBelow),
    sameRateStates,
    sameRateSameTotal,
    hoursRank: hoursStanding?.rank ?? null,
    hoursTied: hoursStanding ? hoursStanding.of - hoursStanding.higher - hoursStanding.lower - 1 : 0,
    tableEnds:
      descending.length > 1
        ? {
            top: { name: nameOf(descending[0]!.stateCode), median: descending[0]!.median },
            bottom: {
              name: nameOf(descending[descending.length - 1]!.stateCode),
              median: descending[descending.length - 1]!.median,
            },
          }
        : null,
    fivePlaces: { up: fiveUp, down: fiveDown },
    rateWindow: rated
      .slice(Math.max(0, ownRateIndex - 2), ownRateIndex + 3)
      .map((row) => ({
        rank: 1 + rated.filter((other) => other.hourlyMedian! > row.hourlyMedian!).length,
        name: nameOf(row.stateCode),
        rate: row.hourlyMedian!,
        isSelf: row.stateCode === stateCode,
      })),
    percentile:
      moderatePeers.length > 1 ? Math.round((statesLower / (moderatePeers.length - 1)) * 100) : 100,
    peerWindow,
    rankSensitivity: {
      toPassAbove: aboveRow ? aboveRow.median - own.median : null,
      toDropBelow: belowRow ? own.median - belowRow.median : null,
    },
    rowsWithinTenPercent,
    ...crossCategoryFacts(stateCode, categorySlug),
  };
}

/* -------------------------------------------------------------------------
 * Sentence builders.
 *
 * Each returns a DIFFERENT sentence shape depending on which bucket this
 * state's own figures fall into, so two sibling pages differ structurally
 * rather than by number substitution alone. Every claim is literally true of
 * the bucket it is selected for, and every figure traces to the seed row.
 * ---------------------------------------------------------------------- */

const usd = (value: number) => formatCurrency(Math.round(value));

const countStates = (n: number) => `${n} ${n === 1 ? "state" : "states"}`;

const countPlaces = (n: number) => `${n} ${n === 1 ? "place" : "places"}`;

const hourWord = (n: number) => (n === 1 ? "hour" : "hours");

const haveVerb = (n: number) => (n === 1 ? "has" : "have");

/** What states are ranked on: "divorce cost", "real estate closing attorney fee", "personal injury case expense". */
const measured = (ctx: StateCostContext, matterLabel: string) =>
  `${matterLabel} ${ctx.basis.noun}`.replace(" case case ", " case ");

const onTotal = (ctx: StateCostContext, total = "total cost") => (ctx.basis.isTotal ? total : `the ${ctx.basis.noun}`);

const tableOf = (ctx: StateCostContext, matterLabel: string) =>
  `${matterLabel} ${ctx.basis.kind}table`.replace(" case case-", " case-");

const aMedian = (ctx: StateCostContext) => `${aOrAn(ctx.basis.median)} ${ctx.basis.median}`;

/** The states at one figure, all of them up to four; past that, three names stand for the count beside them. */
const levelNames = (names: readonly string[]) =>
  names.length > 4 ? `${joinList(names.slice(0, 3))} among them` : joinList(names);

const sameFigure = (names: readonly string[], amount: number, tail = "") =>
  names.length > 3
    ? `${names.length} other tracked states, ${joinList(names.slice(0, 3))} among them, have the same ${usd(amount)}${tail}.`
    : `${joinList(names)} ${haveVerb(names.length)} the same ${usd(amount)}${tail}.`;

/** A per-month figure divides by the midpoint of the assumed range, so the sentence names that midpoint. */
export const durationBasis = (tier: Pick<TierFacts, "duration" | "durationMonths">, range = `the ${tier.duration}`): string =>
  /\d\s*[-–]\s*\d/.test(tier.duration ?? "") ? `the ${tier.durationMonths}-month midpoint of ${range}` : range;

const tierMidpointGap = (median: number, midpoint: number, mode: "over-under" | "off") => {
  const gap = Math.round(Math.abs(median - midpoint));
  if (gap === 0) return `exactly on the ${usd(midpoint)} tier midpoint`;
  if (mode === "off") return `${usd(gap)} off the ${usd(midpoint)} tier midpoint`;
  return `${usd(gap)} ${median >= midpoint ? "over" : "under"} the ${usd(midpoint)} tier midpoint`;
};

const tierMidpointGapClause = (tier: TierFacts) => {
  const gap = tier.median - tier.peerMedian;
  if (Math.round(Math.abs(gap)) === 0) return `exactly on its ${usd(tier.peerMedian)} tier midpoint`;
  const pct = tier.peerMedian > 0 ? Math.abs(percentDiff(tier.median, tier.peerMedian)) : 0;
  return `${usd(Math.abs(gap))} (${pct}%) ${gap > 0 ? "over" : "under"} its ${usd(tier.peerMedian)} tier midpoint`;
};

const tierMidpointClosing = (simple: TierFacts, complex: TierFacts) =>
  `Against the tier midpoints, the simple tier is ${tierMidpointGapClause(simple)} and the complex tier is ${tierMidpointGapClause(complex)}.`;

/** Where the state sits in the table, and by how much. */
export function rankSentence(ctx: StateCostContext, matterLabel: string): string {
  const { stateName, rank, rankedOutOf, peerMedian, vsPeerPercent, dollarsFromPeerMedian, statesHigher, statesLower } = ctx;
  const gap = usd(Math.abs(dollarsFromPeerMedian));

  if (ctx.direction === "at") {
    return `${stateName} is ${ordinal(rank)} of ${rankedOutOf} by median ${measured(ctx, matterLabel)}, and its ${usd(
      ctx.tiers.moderate!.median,
    )} figure lands within a percent of the ${usd(peerMedian)} midpoint of that table.`;
  }

  switch (ctx.quartile) {
    case 1:
      return `Sorted by ${ctx.basis.median}, ${stateName} is ${ordinal(rank)} of ${rankedOutOf} for ${aOrAn(matterLabel)} ${matterLabel}, placing it in the lowest quarter of the table: ${gap} and ${vsPeerPercent}% below the ${usd(
        peerMedian,
      )} midpoint, with ${statesLower === 0 ? "no state" : countStates(statesLower)} at a lower median still.`;
    case 2:
      return `${stateName} ranks ${ordinal(rank)} of ${rankedOutOf} for ${aOrAn(matterLabel)} ${matterLabel}. Its ${usd(
        ctx.tiers.moderate!.median,
      )} ${ctx.basis.median} trails the ${usd(peerMedian)} table midpoint by ${gap}, which is ${vsPeerPercent}%.`;
    case 3:
      return `At ${ordinal(rank)} of ${rankedOutOf}, ${stateName} sits above the midpoint of the ${tableOf(ctx, matterLabel)}: ${gap} more than the ${usd(
        peerMedian,
      )} median state, or ${vsPeerPercent}%, with ${statesHigher === 0 ? "no state" : countStates(statesHigher)} at a higher median.`;
    case 4:
    default:
      return `${stateName} ranks ${ordinal(rank)} of ${rankedOutOf} for ${aOrAn(matterLabel)} ${matterLabel}, inside the highest quarter of the table. The gap to the ${usd(
        peerMedian,
      )} ${ctx.basis.kind}midpoint is ${gap} — ${vsPeerPercent}% — and ${
        statesHigher === 0
          ? "no state has a higher median"
          : `${countStates(statesHigher)} ${haveVerb(statesHigher)} a higher median`
      }.`;
  }
}

/** Which states bracket this one, by name. */
export function neighborSentence(ctx: StateCostContext, matterLabel: string): string | null {
  const position = positionSentence(ctx, matterLabel);
  if (ctx.tiedStates.length === 0) return position;
  const tie = sameFigure(ctx.tiedStates, ctx.tiers.moderate!.median, ` as ${ctx.stateName}`);
  return position ? `${position} ${tie}` : tie;
}

function positionSentence(ctx: StateCostContext, matterLabel: string): string | null {
  const { neighborAbove, neighborBelow, levelAbove, levelBelow, stateName } = ctx;
  const ownMedian = ctx.tiers.moderate!.median;
  if (!neighborAbove && !neighborBelow) return null;

  if (neighborAbove && neighborBelow) {
    const gapUp = neighborAbove.median - ownMedian;
    const gapDown = ownMedian - neighborBelow.median;
    const total = gapUp + gapDown;
    if (total <= ownMedian * 0.04) {
      return `${neighborAbove.name} (${usd(neighborAbove.median)}) and ${neighborBelow.name} (${usd(
        neighborBelow.median,
      )}) bracket ${stateName} inside ${aOrAn(usd(total))} ${usd(total)} window.`;
    }
    if (gapUp > gapDown * 2) {
      const nearestBelow =
        levelBelow.length === 1
          ? `${levelBelow[0]} is the nearest state below at`
          : `The ${levelBelow.length} nearest states below, ${levelNames(levelBelow)}, are at`;
      const nextUp =
        levelAbove.length === 1
          ? `the next state up, ${levelAbove[0]}, is`
          : `the next ${levelAbove.length} states up, ${levelNames(levelAbove)}, are`;
      return `${nearestBelow} ${usd(neighborBelow.median)} — ${usd(gapDown)} away — while ${nextUp} ${usd(
        gapUp,
      )} away at ${usd(neighborAbove.median)}.`;
    }
    if (gapDown > gapUp * 2) {
      return `${neighborAbove.name}, at ${usd(neighborAbove.median)}, is ${usd(gapUp)} above ${stateName}, and ${neighborBelow.name} at ${usd(neighborBelow.median)} is ${usd(
        gapDown,
      )} below.`;
    }
    return `In the ${tableOf(ctx, matterLabel)} ${stateName} falls between ${neighborBelow.name} at ${usd(
      neighborBelow.median,
    )} and ${neighborAbove.name} at ${usd(neighborAbove.median)}, ${usd(gapDown)} above the first and ${usd(
      gapUp,
    )} below the second.`;
  }

  if (!neighborAbove && neighborBelow) {
    const nextDown =
      levelBelow.length === 1
        ? `the next state down is ${levelBelow[0]} at`
        : `the next ${levelBelow.length} states down, ${levelNames(levelBelow)}, are at`;
    return `No tracked state has a higher median ${measured(ctx, matterLabel)} than ${stateName}; ${nextDown} ${usd(
      neighborBelow.median,
    )}, ${usd(ownMedian - neighborBelow.median)} lower.`;
  }

  const nextAbove =
    levelAbove.length === 1
      ? `the state immediately above is ${levelAbove[0]} at`
      : `the ${levelAbove.length} states immediately above, ${levelNames(levelAbove)}, are at`;
  return `No tracked state has a lower median ${measured(ctx, matterLabel)} than ${stateName}; ${nextAbove} ${usd(
    neighborAbove!.median,
  )}, ${usd(neighborAbove!.median - ownMedian)} higher.`;
}

/** How many peers cluster on the same figure. */
export function clusterSentence(ctx: StateCostContext): string | null {
  const { clusterPeers, stateName } = ctx;
  const ownMedian = ctx.tiers.moderate!.median;

  if (clusterPeers.length === 0) {
    return `Within three percent of ${stateName}'s ${usd(
      ownMedian,
    )} ${ctx.basis.median} there is no other tracked state, so the rank would hold under a change of up to three percent.`;
  }
  if (clusterPeers.length === 1) {
    return `Only one other tracked state, ${clusterPeers[0]}, has ${aMedian(ctx)} within three percent of ${stateName}'s ${usd(
      ownMedian,
    )}.`;
  }
  if (clusterPeers.length <= 3) {
    return `${joinList(clusterPeers)} have ${ctx.basis.median}s within three percent of ${stateName}'s ${usd(
      ownMedian,
    )}.`;
  }
  const named = joinList(clusterPeers.slice(0, 4));
  return `${clusterPeers.length} tracked states ${
    clusterPeers.length === 4 ? `(${named})` : `— ${named} among them —`
  } have ${aMedian(ctx)} within three percent of ${stateName}'s ${usd(
    ownMedian,
  )}. The farthest of them sits ${usd(ctx.clusterSpan)} from that figure.`;
}

/** Rate rank against total rank — the two do not move together. */
export function hourlyPositionSentence(ctx: StateCostContext, matterLabel: string): string | null {
  const { hourlyRank, rankGap, rank, ratedOutOf, stateName } = ctx;
  const hourly = ctx.tiers.moderate!.hourlyMedian;
  if (hourlyRank === null || rankGap === null || !hourly) return null;

  const rateText = `${usd(hourly)} an hour`;

  if (rankGap === 0) {
    return `Ranked by hourly rate instead of by ${ctx.basis.amount}, ${stateName} does not move: ${ordinal(hourlyRank)} on both measures, at ${rateText}.`;
  }
  const matterTotal = `${ctx.basis.isTotal ? "total" : "the"} ${measured(ctx, matterLabel)}`;
  if (rankGap >= 10) {
    return `${stateName}'s modeled median rate of ${rateText} ranks ${ordinal(hourlyRank)} of ${ratedOutOf}, ${rankGap} places above its ${ordinal(rank)} place on ${matterTotal}.`;
  }
  if (rankGap >= 6) {
    return `${stateName}'s modeled median rate of ${rateText} ranks ${ordinal(hourlyRank)} of ${ratedOutOf}, but it is ${ordinal(rank)} on ${matterTotal}.`;
  }
  if (rankGap >= 3) {
    return `${stateName} ranks ${ordinal(hourlyRank)} of ${ratedOutOf} on hourly rate at ${rateText} and ${ordinal(rank)} on ${onTotal(ctx)} — ${rankGap} places apart.`;
  }
  if (rankGap > 0) {
    return `${stateName} is ${ordinal(hourlyRank)} of ${ratedOutOf} on hourly rate at ${rateText} and ${ordinal(rank)} on ${onTotal(ctx)}, ${countPlaces(rankGap)} apart.`;
  }
  if (rankGap <= -10) {
    return `${stateName} sits ${ordinal(hourlyRank)} of ${ratedOutOf} on rate at ${rateText} but ${ordinal(rank)} on ${matterTotal}, ${Math.abs(rankGap)} places higher.`;
  }
  if (rankGap <= -6) {
    return `At ${rateText} ${stateName} is ${ordinal(hourlyRank)} of ${ratedOutOf} on rate, yet ${ordinal(rank)} on ${matterTotal}.`;
  }
  if (rankGap <= -3) {
    return `On hourly rate alone ${stateName} is ${ordinal(hourlyRank)} of ${ratedOutOf} at ${rateText}, ${Math.abs(rankGap)} places behind its ${ordinal(rank)} position on ${onTotal(ctx)}.`;
  }
  return `Rate and ${ctx.basis.amount} sit ${countPlaces(Math.abs(rankGap))} apart — ${ordinal(hourlyRank)} of ${ratedOutOf} at ${rateText} against ${ordinal(rank)} on ${matterTotal}.`;
}

/** Implied billable hours at the moderate tier, against the peer distribution. */
export function hoursSentence(ctx: StateCostContext): string | null {
  const moderate = ctx.tiers.moderate!;
  if (!moderate.hours || !moderate.hourlyMedian) return null;
  const { peerMedianHours, peerMedianRate, stateName } = ctx;
  const { median: medianNoun, amount } = ctx.basis;
  const hours = moderate.hours;

  const comparison =
    peerMedianHours === null
      ? ""
      : hours > peerMedianHours
        ? ` The peer median is ${peerMedianHours} hours; the ${stateName} figure implies ${hours - peerMedianHours} more ${hourWord(hours - peerMedianHours)} than that.`
        : hours < peerMedianHours
          ? ` The peer median is ${peerMedianHours} hours; the ${stateName} figure implies ${peerMedianHours - hours} fewer ${hourWord(
              peerMedianHours - hours,
            )} than that${
              peerMedianRate === null
                ? "."
                : peerMedianRate === moderate.hourlyMedian
                  ? `, at the same ${usd(peerMedianRate)} an hour as the peer median.`
                  : `, at ${usd(moderate.hourlyMedian)} an hour against ${aOrAn(usd(peerMedianRate))} ${usd(peerMedianRate)} peer median.`
            }`
          : ` That rounds to the same ${peerMedianHours} hours as the peer median.`;

  if (hours >= 45) {
    return `Divide the ${usd(moderate.median)} ${medianNoun} by the ${usd(
      moderate.hourlyMedian,
    )} median rate and the result is about ${hours} hours, as if the whole estimate were lawyer time.${comparison}`;
  }
  if (hours >= 25) {
    return `If the whole ${usd(moderate.median)} ${medianNoun} were lawyer time at the ${usd(
      moderate.hourlyMedian,
    )} median rate, it would be roughly ${hours} hours.${comparison}`;
  }
  if (hours >= 12) {
    return `At ${usd(moderate.hourlyMedian)} an hour, the ${usd(
      moderate.median,
    )} ${medianNoun} would be about ${hours} hours if all of it were lawyer time.${comparison}`;
  }
  return `If the whole ${usd(moderate.median)} ${medianNoun} were lawyer time, it would be about ${hours} ${hourWord(hours)} at the ${usd(
    moderate.hourlyMedian,
  )} median rate, and a single added hour would move the ${amount} by ${Math.round((moderate.hourlyMedian / moderate.median) * 100)}%.${comparison}`;
}

/**
 * The complexity step, decomposed. Cost multiple = hours multiple x rate
 * multiple; showing both factors separates "more work" from "pricier work",
 * and the hours factor is what varies between states.
 */
export function escalationSentence(ctx: StateCostContext, matterLabel: string): string | null {
  const simple = ctx.tiers.simple;
  const complex = ctx.tiers.complex;
  const { hoursMultiple, rateMultiple, costMultiple, stateName } = ctx;
  if (!simple || !complex || hoursMultiple === null || rateMultiple === null || costMultiple === null) {
    return null;
  }

  const arithmetic = `${simple.hours} hours at ${usd(simple.hourlyMedian!)} becomes ${complex.hours} hours at ${usd(
    complex.hourlyMedian!,
  )}`;

  if (hoursMultiple >= 5) {
    return `Moving from a simple to a complex ${matterLabel} multiplies the ${stateName} ${ctx.basis.amount} by ${costMultiple}x: ${arithmetic}. The implied hours grow ${hoursMultiple}x and the rate grows ${rateMultiple}x.`;
  }
  if (hoursMultiple >= 4.4) {
    return `The ${costMultiple}x step from the simple to the complex tier comes with ${hoursMultiple}x the implied hours and ${rateMultiple}x the rate — ${arithmetic}.`;
  }
  if (hoursMultiple >= 3.9) {
    return `${stateName} has ${aOrAn(String(costMultiple))} ${costMultiple}x gap between its simple and complex ${matterLabel} ${ctx.basis.median}s. The implied hours are ${hoursMultiple}x and the rate is ${rateMultiple}x: ${arithmetic}.`;
  }
  const step = ctx.basis.isTotal
    ? `A complex ${matterLabel} costs ${costMultiple}x a simple one`
    : `The ${ctx.basis.noun} for a complex ${matterLabel} is ${costMultiple}x that of a simple one`;
  return `${step} in ${stateName}, and the implied workload rises ${hoursMultiple}x, as ${arithmetic}, against a ${rateMultiple}x rise in the rate.`;
}

/** The state's rank at each tier and the net difference between the simple and complex ranks. */
export function trajectorySentence(ctx: StateCostContext): string | null {
  const simple = ctx.tiers.simple;
  const moderate = ctx.tiers.moderate!;
  const complex = ctx.tiers.complex;
  const { tierRankShift, stateName, rankedOutOf } = ctx;
  if (!simple?.rank || !complex?.rank || tierRankShift === null || !moderate.rank) return null;

  const path = `${ordinal(simple.rank)} at the simple tier, ${ordinal(moderate.rank)} at moderate, ${ordinal(
    complex.rank,
  )} at complex`;

  const net = `a net difference of ${countPlaces(Math.abs(tierRankShift))} between the simple and complex tiers`;
  if (Math.abs(tierRankShift) >= 10) {
    return `${stateName} is ${path} of ${rankedOutOf}, ${net}. ${tierMidpointClosing(simple, complex)}`;
  }
  if (Math.abs(tierRankShift) >= 4) {
    return `Rank by tier: ${path} of ${rankedOutOf}, ${net}.`;
  }
  const spread = ctx.tierRankSpread ?? 0;
  return `Rank by tier: ${path} of ${rankedOutOf}, ${
    spread === 0 ? "the same rank at all three tiers" : `a spread of ${countPlaces(spread)} between the highest and lowest of the three`
  }.`;
}

/** Whether adjacent tiers' bands overlap: a structural yes/no that differs by state. */
export function overlapSentence(ctx: StateCostContext): string | null {
  const simple = ctx.tiers.simple;
  const moderate = ctx.tiers.moderate!;
  const complex = ctx.tiers.complex;
  const { overlapSimpleModerate, overlapModerateComplex, stateName } = ctx;
  if (!simple || !complex || overlapSimpleModerate === null || overlapModerateComplex === null) {
    return null;
  }

  if (overlapSimpleModerate && overlapModerateComplex) {
    return `The three bands overlap or touch in ${stateName}: the simple tier reaches ${usd(
      simple.high,
    )} while the moderate tier starts at ${usd(moderate.low)}, and the moderate tier reaches ${usd(
      moderate.high,
    )} while the complex tier starts at ${usd(complex.low)}.`;
  }
  if (overlapSimpleModerate && !overlapModerateComplex) {
    const lowerTwo =
      simple.high === moderate.low
        ? `The lower two bands meet at ${usd(moderate.low)}`
        : `The lower two bands run into each other — the simple tier tops out at ${usd(
            simple.high,
          )} against a moderate floor of ${usd(moderate.low)} —`;
    return `${lowerTwo} but there is a clear gap of ${usd(
      complex.low - moderate.high,
    )} between the moderate ceiling of ${usd(moderate.high)} and the complex floor of ${usd(complex.low)}.`;
  }
  if (!overlapSimpleModerate && overlapModerateComplex) {
    return `${usd(moderate.low - simple.high)} separates the simple ceiling of ${usd(
      simple.high,
    )} from the moderate floor of ${usd(
      moderate.low,
    )}, while the moderate and complex bands ${
      moderate.high === complex.low
        ? `meet at ${usd(complex.low)}`
        : `overlap from ${usd(complex.low)} to ${usd(moderate.high)}`
    }.`;
  }
  return `Neither pair of adjacent bands touches: ${usd(moderate.low - simple.high)} of clear space between the simple and moderate tiers, and ${usd(
    complex.low - moderate.high,
  )} between the moderate and complex tiers.`;
}

/** The absolute width of the quoted band, and what it buys in hours. */
export function bandSentence(ctx: StateCostContext): string | null {
  const moderate = ctx.tiers.moderate!;
  const { peerMedianBandWidth, stateName } = ctx;
  if (moderate.bandWidth <= 0) return null;

  const extraHours =
    moderate.hourlyMedian && moderate.hourlyMedian > 0
      ? Math.round(moderate.bandWidth / moderate.hourlyMedian)
      : null;
  const hoursClause = extraHours
    ? ` End to end that is ${extraHours} hours at ${usd(moderate.hourlyMedian!)}.`
    : "";

  const delta = moderate.bandWidth - peerMedianBandWidth;
  const comparison =
    peerMedianBandWidth <= 0
      ? ""
      : delta === 0
        ? `, the same as the peer-median band of ${usd(peerMedianBandWidth)}`
        : `, which is ${usd(Math.abs(delta))} ${delta > 0 ? "wider" : "narrower"} than the peer-median band of ${usd(peerMedianBandWidth)}`;

  return `The ${stateName} moderate ${ctx.basis.kind}band spans ${usd(moderate.low)} to ${usd(moderate.high)} — ${usd(moderate.bandWidth)}${comparison}.${hoursClause}`;
}

/** What the median works out to per month of the recorded timeline. */
export function tempoSentence(ctx: StateCostContext, matterLabel: string): string | null {
  const moderate = ctx.tiers.moderate!;
  if (!moderate.durationMonths || moderate.durationMonths <= 0 || !moderate.duration) return null;
  const perMonth = Math.round(moderate.median / moderate.durationMonths);
  const complex = ctx.tiers.complex;
  const { stateName } = ctx;

  if (complex?.durationMonths && complex.durationMonths > 0) {
    const complexPerMonth = Math.round(complex.median / complex.durationMonths);
    return `The ${usd(moderate.median)} moderate ${ctx.basis.median} is about ${usd(
      perMonth,
    )} a month at ${durationBasis(moderate)} assumed for a moderate ${matterLabel}, and the ${usd(
      complex.median,
    )} complex median is ${usd(complexPerMonth)} a month at ${durationBasis(
      complex,
    )} assumed for a complex one. Both durations are national figures for this matter, not specific to ${stateName}.`;
  }

  return `At ${durationBasis(moderate)} the estimate assumes for a moderate matter (a national figure for this matter and complexity, not specific to ${stateName}), the ${usd(
    moderate.median,
  )} ${ctx.basis.median} is roughly ${usd(perMonth)} a month of elapsed time.`;
}

/** Where this matter type sits among the matter types in the same state whose figures are attorney costs. */
export function categoryMixSentence(ctx: StateCostContext, matterLabel: string): string | null {
  const order = matterOrderSentence(ctx, matterLabel);
  return (
    order &&
    `${order} Personal injury is left out of that order because its figures are case expenses only. The real estate closing figure is attorney fees only, not total closing costs.`
  );
}

function matterOrderSentence(ctx: StateCostContext, matterLabel: string): string | null {
  const {
    categoryRankInState,
    categoryHigherInState,
    categoryLowerInState,
    categoryCountInState,
    categoryAbove,
    categoryBelow,
    topCategory,
    stateName,
  } = ctx;
  if (!categoryRankInState || categoryCountInState < 2) return null;
  const ownMedian = ctx.tiers.moderate!.median;
  const own = `${usd(ownMedian)}${ctx.basis.isTotal ? "" : ` in ${ctx.basis.nouns}`}`;
  const level = (name: string | null) => ctx.categoryTable.find((row) => row.name === name)?.median === ownMedian;
  const tiedCount = ctx.categoryTable.filter((row) => !row.caseExpense && row.median === ownMedian).length - 1;
  const sharedWith = tiedCount === 1 ? "one other matter type" : `${tiedCount} other matter types`;

  if (categoryHigherInState === 0 && categoryBelow) {
    if (tiedCount > 0) {
      return `At ${own}, ${aOrAn(matterLabel)} ${matterLabel} has the highest median of the ${categoryCountInState} matter types compared in ${stateName}, shared with ${sharedWith}.`;
    }
    return `Against the other matter types compared in ${stateName}, ${aOrAn(matterLabel)} ${matterLabel} carries the largest median of the ${categoryCountInState} at ${own}, ahead of ${categoryBelow}.`;
  }
  if (categoryLowerInState === 0 && categoryAbove) {
    if (tiedCount > 0) {
      return `At ${own}, ${aOrAn(matterLabel)} ${matterLabel} has the lowest median of the ${categoryCountInState} matter types compared in ${stateName}, shared with ${sharedWith}.`;
    }
    return `Among the ${categoryCountInState} matter types compared in ${stateName}, ${aOrAn(matterLabel)} ${matterLabel} has the smallest median at ${own}, below ${categoryAbove}.`;
  }
  const shareClause =
    topCategory && topCategory.median > 0
      ? `, at ${Math.round((ownMedian / topCategory.median) * 100)}% of ${topCategory.name} (${usd(
          topCategory.median,
        )})`
      : "";
  if (categoryRankInState <= Math.ceil(categoryCountInState / 3)) {
    return `${own} ranks ${aOrAn(matterLabel)} ${matterLabel} ${ordinal(
      categoryRankInState,
    )} of ${categoryCountInState} in ${stateName}, ${level(categoryAbove) ? "level with" : "under"} ${categoryAbove}, ${level(categoryBelow) ? "level with" : "over"} ${categoryBelow}${shareClause}.`;
  }
  return `In ${stateName} ${aOrAn(matterLabel)} ${matterLabel} is ${ordinal(categoryRankInState)} of ${categoryCountInState} at ${own}, between ${categoryAbove} and ${categoryBelow}${shareClause}.`;
}

/** How consistently the state ranks across the matter types it is tracked for. */
export function consistencySentence(ctx: StateCostContext, matterLabel: string): string | null {
  const { strongestCategoryRank, weakestCategoryRank, rank, stateName } = ctx;
  if (!strongestCategoryRank || !weakestCategoryRank) return null;
  const gap = weakestCategoryRank.rank / weakestCategoryRank.of - strongestCategoryRank.rank / strongestCategoryRank.of;
  if (gap <= 0) return null;
  const spread = Math.round(gap * 100);

  const own = strongestCategoryRank.isSelf || weakestCategoryRank.isSelf
    ? ""
    : ` For ${aOrAn(matterLabel)} ${matterLabel} it ranks ${ordinal(rank)} of ${ctx.rankedOutOf}.`;
  const best = `${ordinal(strongestCategoryRank.rank)} of ${strongestCategoryRank.of}`;
  const worst = `${ordinal(weakestCategoryRank.rank)} of ${weakestCategoryRank.of}`;

  return `Across practice areas ${stateName} ranges from ${best} for ${strongestCategoryRank.name} to ${worst} for ${weakestCategoryRank.name} — a spread of ${spread} percent of the table.${own}`;
}

/**
 * How far the recorded median would have to move to change the ranking, and
 * how crowded this part of the table is. Both are properties of where the
 * state sits in the distribution, so both differ page to page.
 */
export function sensitivitySentence(ctx: StateCostContext): string | null {
  const { rankSensitivity, rowsWithinTenPercent, stateName } = ctx;
  const { toPassAbove, toDropBelow } = rankSensitivity;
  if (toPassAbove === null && toDropBelow === null) return null;

  const { up, down } = rowsWithinTenPercent;

  const tied = ctx.tiedStates.length;
  if (tied > 0) {
    return `${tied === 1 ? "Another tracked state has" : `${tied} other tracked states have`} the same ${usd(
      ctx.tiers.moderate!.median,
    )} ${ctx.basis.median}. Within ten percent of that figure the field holds ${up} above and ${down} below.`;
  }

  const nextUp = ctx.neighborAbove?.name;
  const nextDown = ctx.neighborBelow?.name;
  const moveClause =
    toPassAbove !== null && toDropBelow !== null
      ? `${usd(toPassAbove)} up reaches ${nextUp} and ${usd(toDropBelow)} down reaches ${nextDown}`
      : toPassAbove !== null
        ? `${usd(toPassAbove)} more reaches ${nextUp}`
        : `${usd(toDropBelow!)} less reaches ${nextDown}`;

  if (up + down === 0) {
    return `${moveClause}, and no other tracked state sits within ten percent of the ${stateName} figure.`;
  }
  return `${moveClause}. Within ten percent of the ${stateName} figure the field holds ${up} above and ${down} below.`;
}

/**
 * Assumption items, SELECTED by this state's own figures. Different states
 * qualify for different items, receive them in a different order, and each item
 * carries the state's numbers — so the list is not a fixed block of prose. The
 * pool is deliberately larger than the number of items any one page renders,
 * and the two universal caveats are themselves written in alternatives, because
 * a shared closing block was one of the largest identical passages a 5-gram
 * measurement found between two sibling pages.
 */
export function assumptionItems(ctx: StateCostContext, matterLabel: string): string[] {
  const moderate = ctx.tiers.moderate!;
  const simple = ctx.tiers.simple;
  const complex = ctx.tiers.complex;
  const conditional: string[] = [];
  const near = ctx.clusterPeers.length;
  const { amount } = ctx.basis;

  if (near >= 4) {
    conditional.push(
      `${near} tracked states have ${aMedian(ctx)} within three percent of ${usd(moderate.median)} — about ${usd(
        moderate.median * 0.03,
      )} either way — so a revision of that size could move ${ctx.stateName} past as many as ${Math.max(
        ctx.clusterReach.up,
        ctx.clusterReach.down,
      )} places.`,
    );
  } else if (near === 0) {
    conditional.push(
      `No other tracked state's ${ctx.basis.median} is within three percent of ${usd(
        moderate.median,
      )}, so the rank would hold under a revision of that size.`,
    );
  } else {
    const names =
      near === 1 ? ctx.clusterPeers[0]! : `${ctx.clusterPeers.slice(0, -1).join(", ")} and ${ctx.clusterPeers[near - 1]}`;
    conditional.push(
      `${names} ${near === 1 ? `has ${aMedian(ctx)}` : `have ${ctx.basis.median}s`} within three percent of ${usd(
        moderate.median,
      )}.`,
    );
  }

  if (ctx.rankGap !== null && Math.abs(ctx.rankGap) >= 6) {
    conditional.push(
      `Rate and ${amount} differ by ${Math.abs(ctx.rankGap)} places (${ordinal(
        ctx.hourlyRank!,
      )} on rate against ${ordinal(ctx.rank)} on ${amount}): the rate is ${usd(
        moderate.hourlyMedian ?? 0,
      )} and the ${amount} ${usd(moderate.median)}.`,
    );
  } else if (ctx.rankGap === 0) {
    conditional.push(
      `Rate and ${amount} both rank ${ctx.stateName} ${ordinal(ctx.rank)}: ${usd(moderate.hourlyMedian ?? 0)} an hour and ${usd(
        moderate.median,
      )} in ${ctx.basis.isTotal ? "total" : ctx.basis.nouns}.`,
    );
  } else if (ctx.rankGap !== null) {
    conditional.push(
      `Rate and ${amount} sit ${countPlaces(Math.abs(ctx.rankGap))} apart (${ordinal(
        ctx.hourlyRank!,
      )} against ${ordinal(ctx.rank)}).`,
    );
  }

  if (ctx.overlapSimpleModerate && simple) {
    conditional.push(
      moderate.low === simple.high
        ? `${usd(moderate.low)} is both the simple ceiling and the moderate floor.`
        : `${usd(moderate.low)}–${usd(simple.high)} falls inside both the simple and moderate bands.`,
    );
  } else if (simple) {
    conditional.push(
      `${usd(simple.high)} to ${usd(moderate.low)} falls between the simple and moderate bands.`,
    );
  }

  if (ctx.overlapModerateComplex && complex) {
    conditional.push(
      `The moderate band reaches ${usd(moderate.high)} while the complex band starts at ${usd(complex.low)}.`,
    );
  } else if (complex) {
    conditional.push(
      `${usd(complex.low - moderate.high)} of clear space separates the moderate ceiling from the complex floor.`,
    );
  }

  if (ctx.tierRankShift !== null && Math.abs(ctx.tierRankShift) >= 8) {
    conditional.push(
      `The ${ctx.stateName} rank is ${ordinal(simple?.rank ?? ctx.rank)} at the simple tier, ${ordinal(
        ctx.rank,
      )} at moderate and ${ordinal(complex?.rank ?? ctx.rank)} at complex, a spread of ${
        ctx.tierRankSpread ?? Math.abs(ctx.tierRankShift)
      } places.`,
    );
  }

  const otherCosts = ctx.basis.isTotal ? ", although a total can include costs other than attorney time" : "";
  if (moderate.hours && moderate.hours >= 35) {
    conditional.push(
      `The ${moderate.hours} implied hours are arithmetic, not a timesheet: they treat all of ${usd(
        moderate.median,
      )} as attorney time at ${usd(moderate.hourlyMedian ?? 0)}${otherCosts}.`,
    );
  } else if (moderate.hours) {
    conditional.push(
      `${usd(moderate.median)} ÷ ${usd(moderate.hourlyMedian ?? 0)} comes to about ${
        moderate.hours
      } hours. That is arithmetic, not a timesheet: it treats the whole estimate for ${aOrAn(
        matterLabel,
      )} ${matterLabel} as attorney time${otherCosts}.`,
    );
  }

  const { neighborAbove: higher, neighborBelow: lower } = ctx;
  const tied = ctx.tiedStates.length;
  const legalFees = `Legal fees change over time, and any change since these estimates were modeled is absent from the ${usd(
    moderate.median,
  )} ${ctx.basis.median}.`;
  const rankItem =
    ctx.rank > Math.round(ctx.rankedOutOf / 2)
      ? legalFees
      : higher
        ? `A rise of ${usd(higher.median - moderate.median)} in the ${ctx.stateName} ${ctx.basis.median}, to ${higher.name}'s ${usd(
            higher.median,
          )}, would move it up from ${ordinal(ctx.rank)}.`
        : tied > 0
          ? `${ctx.stateName} holds ${ordinal(ctx.rank)} with no state above it, but ${
              tied === 1 ? "another state has" : `${tied} other states have`
            } the same ${usd(moderate.median)}, so any fall in its figure would lower its rank.`
          : lower
            ? `${ctx.stateName} holds ${ordinal(ctx.rank)} with no state above it; a fall of more than ${usd(
                moderate.median - lower.median,
              )}, to below ${lower.name}'s ${usd(lower.median)}, would be needed to lower its rank.`
            : legalFees;

  const universal = [
    ctx.quartile >= 3
      ? `The ${usd(moderate.low)}–${usd(moderate.high)} band is a single estimate for all of ${
          ctx.stateName
        }, with no figures for smaller areas behind it.`
      : `The ${usd(moderate.low)}–${usd(
          moderate.high,
        )} band is one statewide estimate with no county breakdown behind it.`,
    rankItem,
  ];

  return [...conditional, ...universal];
}

/**
 * The opening "what is actually recorded" block. Deliberately describes THIS
 * state's composition rather than the general methodology, which lives once on
 * the legal-fees guide instead of being restated on every programmatic page.
 * The connective phrasing is chosen by quartile so that two states in different
 * parts of the table introduce their rows differently.
 */
export function datasetSentences(ctx: StateCostContext): string[] {
  const moderate = ctx.tiers.moderate!;
  const simple = ctx.tiers.simple;
  const complex = ctx.tiers.complex;
  const out: string[] = [];

  const rate = (tier: TierFacts) =>
    tier.hourlyMedian && tier.hourlyMedian > 0
      ? ` at ${usd(tier.hourlyLow ?? 0)}–${usd(tier.hourlyHigh ?? 0)}/hr`
      : "";

  const tierParts: string[] = [];
  if (simple) {
    tierParts.push(
      `simple, ${usd(simple.low)}–${usd(simple.high)}${rate(simple)}${simple.duration ? ` over ${simple.duration}` : ""}`,
    );
  }
  tierParts.push(
    `moderate, ${usd(moderate.low)}–${usd(moderate.high)}${rate(moderate)}${moderate.duration ? ` over ${moderate.duration}` : ""}`,
  );
  if (complex) {
    tierParts.push(
      `complex, ${usd(complex.low)}–${usd(complex.high)}${rate(complex)}${complex.duration ? ` over ${complex.duration}` : ""}`,
    );
  }

  const estimates = `${ctx.stateName} carries ${tierParts.length} ${
    ctx.basis.isTotal ? "cost estimates" : `estimates of ${ctx.basis.nouns}`
  } — ${tierParts.join("; ")} — on ${ctx.sourceCount} shared ${
    ctx.sourceCount === 1 ? "citation" : "citations"
  }.`;

  switch (ctx.quartile) {
    case 1:
      out.push(`${estimates} Those figures place it in the lower quarter of the table.`);
      break;
    case 2:
      out.push(`${estimates} They put it at or below the midpoint of the table${ctx.straddlesQuarter ? "" : " without reaching the bottom quarter"}.`);
      break;
    case 3:
      out.push(`${estimates} They put it at or above the midpoint${ctx.straddlesQuarter ? " of the table" : ", short of the top quarter"}.`);
      break;
    default:
      out.push(`${estimates} Those figures put it in the top quarter of the table.`);
  }

  const floorGap = moderate.median - moderate.low;
  const ceilingGap = moderate.high - moderate.median;
  out.push(
    `${usd(moderate.median)} is ${
      floorGap === ceilingGap ? "a median and also the middle of the band" : "a median, not the middle of the band"
    } — ${usd(
      floorGap,
    )} above the ${usd(moderate.low)} floor, ${usd(ceilingGap)} under the ${usd(
      moderate.high,
    )} ceiling. Every rank among states on this page is out of ${ctx.rankedOutOf}: the 50 states and the District of Columbia.`,
  );

  return out;
}

/**
 * The ranked neighbourhood at the OTHER two tiers. The states bracketing a
 * given state change tier by tier — a state can be surrounded by one set of
 * peers on straightforward matters and a completely different set on contested
 * ones — so these sentences carry names and figures that the moderate-tier
 * paragraphs above do not.
 */
export function tierNeighborSentences(ctx: StateCostContext): string[] {
  const out: string[] = [];
  const simple = ctx.tiers.simple;
  const complex = ctx.tiers.complex;

  if (simple?.rank && simple.neighborAbove && simple.neighborBelow) {
    const above = simple.neighborAbove;
    const below = simple.neighborBelow;
    out.push(
      `The ${usd(simple.median)} ${ctx.basis.median} is ${ordinal(simple.rank)} of ${
        ctx.rankedOutOf
      } at the simple tier, under ${above.name} (${usd(above.median)}) and over ${below.name} (${usd(
        below.median,
      )}), ${tierMidpointGap(
        simple.median,
        simple.peerMedian,
        "over-under",
      )}.`,
    );
  } else if (simple?.rank) {
    out.push(
      `At the simple tier ${ctx.stateName}'s ${usd(simple.median)} ${ctx.basis.median} ranks ${ordinal(
        simple.rank,
      )} of ${ctx.rankedOutOf}, against a tier midpoint of ${usd(simple.peerMedian)}.`,
    );
  }

  if (complex?.rank && complex.neighborAbove && complex.neighborBelow) {
    const above = complex.neighborAbove;
    const below = complex.neighborBelow;
    out.push(
      `The ${usd(complex.median)} ${ctx.basis.median} is ${ordinal(complex.rank)} of ${
        ctx.rankedOutOf
      } at the complex tier, between ${above.name} (${usd(above.median)}) and ${below.name} (${usd(
        below.median,
      )}), ${tierMidpointGap(complex.median, complex.peerMedian, "off")}.`,
    );
  } else if (complex?.rank) {
    out.push(
      `At the complex tier ${ctx.stateName}'s ${usd(complex.median)} ${ctx.basis.median} ranks ${ordinal(
        complex.rank,
      )} of ${ctx.rankedOutOf}, against a tier midpoint of ${usd(complex.peerMedian)}.`,
    );
  }

  return out;
}

/**
 * Whether this state is uniformly priced across practice areas, or carries a
 * much larger premium in some than in others. Which matter types sit at each
 * end differs by state, and so does the size of the spread between them.
 */
export function premiumSentence(ctx: StateCostContext): string | null {
  const { highestPremium, lowestPremium } = ctx;
  if (!highestPremium || !lowestPremium || highestPremium.name === lowestPremium.name) return null;

  const describe = (entry: { name: string; percent: number }) =>
    entry.percent === 0
      ? `${entry.name} sits within a percent of its own midpoint`
      : entry.percent > 0
        ? `${entry.name} runs ${entry.percent}% above its own midpoint`
        : `${entry.name} runs ${Math.abs(entry.percent)}% below its own midpoint`;

  const spread = highestPremium.percent - lowestPremium.percent;
  const closing =
    highestPremium.percent > 0 && lowestPremium.percent < 0
      ? " Some tracked matter types run above their own midpoint here and others run below."
      : lowestPremium.percent > 0
        ? " Every tracked matter type runs above its own midpoint here."
        : highestPremium.percent < 0
          ? " Every tracked matter type runs below its own midpoint here."
          : "";

  return `Measured against each matter's own midpoint, ${describe(highestPremium)} while ${describe(
    lowestPremium,
  )} — ${aOrAn(String(spread))} ${spread}-point spread between the extremes.${closing}`;
}

/**
 * The rate ranking is a separate table from the cost ranking, with a different
 * set of states around this one and — because 51 states share far fewer
 * distinct median rates than distinct medians — an identifiable group of states
 * recording exactly the same rate. Both are per-state facts the cost ranking
 * does not carry.
 */
export function rateGroupSentences(ctx: StateCostContext, matterLabel: string): string[] {
  const moderate = ctx.tiers.moderate!;
  if (!moderate.hourlyMedian || ctx.hourlyRank === null) return [];
  const out: string[] = [];
  const { amount } = ctx.basis;

  const above = ctx.hourlyNeighborAbove;
  const below = ctx.hourlyNeighborBelow;
  if (above && below) {
    const { neighborAbove: costAbove, neighborBelow: costBelow } = ctx;
    const costPair = [costAbove, costBelow];
    const samePair = [above, below].every(({ name }) => costPair.some((row) => row?.name === name));
    const levelWithPair = costPair.every((row) => row && [above, below].some(({ median }) => median === row.median));
    const pairing = samePair
      ? ` — the same two states that bracket it on ${measured(ctx, matterLabel)}`
      : levelWithPair || !costAbove || !costBelow
        ? ""
        : `; by ${measured(ctx, matterLabel)} it sits between ${costAbove.name} and ${costBelow.name}`;
    out.push(
      `${usd(
        moderate.hourlyMedian,
      )} an hour puts ${ctx.stateName} between ${above.name} (${usd(above.rate)}) and ${below.name} (${usd(
        below.rate,
      )})${pairing}.`,
    );
  } else if (above) {
    const level = ctx.hourlyLevelAbove;
    out.push(
      `No tracked state has a lower median rate than ${ctx.stateName}'s ${usd(moderate.hourlyMedian)}; ${
        level.length === 1
          ? `the next state up is ${level[0]} at`
          : `the next ${level.length} states up, ${levelNames(level)}, are at`
      } ${usd(above.rate)}.`,
    );
  } else if (below) {
    const level = ctx.hourlyLevelBelow;
    out.push(
      `${ctx.stateName}'s ${usd(moderate.hourlyMedian)} median rate is the highest of the tracked states; ${
        level.length === 1
          ? `the next one down is ${level[0]} at`
          : `the next ${level.length} states down, ${levelNames(level)}, are at`
      } ${usd(below.rate)}.`,
    );
  }

  if (ctx.sameRateStates.length === 0) {
    out.push(
      `No other tracked state has a median rate of ${usd(moderate.hourlyMedian)}.`,
    );
  } else if (ctx.sameRateStates.length <= 3) {
    const alike = ctx.sameRateSameTotal;
    const totals =
      alike.length === 0
        ? `${amount}s do.`
        : alike.length === ctx.sameRateStates.length
          ? `and neither can the ${amount}, which is also ${usd(moderate.median)}.`
          : `and ${joinList(alike)} also ${haveVerb(alike.length)} the same ${usd(moderate.median)} ${amount}.`;
    out.push(
      `${joinList(ctx.sameRateStates)} ${haveVerb(ctx.sameRateStates.length)} the same ${usd(
        moderate.hourlyMedian,
      )}: rate cannot separate them, ${totals}`,
    );
  } else {
    const named = joinList(ctx.sameRateStates.slice(0, 4));
    out.push(
      `${ctx.sameRateStates.length} other states have exactly ${usd(moderate.hourlyMedian)}${
        ctx.sameRateStates.length === 4 ? `: ${named}.` : ` — ${named} among them.`
      }`,
    );
  }

  const simple = ctx.tiers.simple;
  const complex = ctx.tiers.complex;
  if (simple?.hourlyMedian && complex?.hourlyMedian) {
    out.push(
      `The ${usd(moderate.median)} ${ctx.basis.median} buys ${Math.round(
        moderate.median / simple.hourlyMedian,
      )} hours at ${usd(simple.hourlyMedian)}, ${moderate.hours ?? 0} at ${usd(
        moderate.hourlyMedian,
      )}, ${Math.round(moderate.median / complex.hourlyMedian)} at ${usd(
        complex.hourlyMedian,
      )}.`,
    );
  }

  return out;
}

/** One worked calculation: a bolded lead-in and the body prose. */
export interface CalculationBlock {
  lead: string;
  body: string;
}

/**
 * Three calculations from this state's own rows. Each has alternative FORMS
 * selected by the state's figures, so sibling pages do not merely substitute
 * numbers into one fixed worked example — the arithmetic being demonstrated
 * differs as well.
 */
export function calculationBlocks(ctx: StateCostContext, matterLabel: string): CalculationBlock[] {
  const simple = ctx.tiers.simple;
  const moderate = ctx.tiers.moderate!;
  const complex = ctx.tiers.complex;
  const blocks: CalculationBlock[] = [];

  /* 1 — the simple tier, framed either by time or by the gap to moderate. */
  if (simple?.hours && simple.hourlyMedian && moderate.hours) {
    const hourGap = moderate.hours - simple.hours;
    const moneyGap = moderate.median - simple.median;
    if (simple.durationMonths && simple.durationMonths > 0) {
      blocks.push({
        lead: "Simple tier.",
        body: `The ${usd(simple.median)} ${ctx.basis.median} ÷ ${usd(simple.hourlyMedian)} an hour = about ${
          simple.hours
        } hours, spread over ${durationBasis(simple, `the assumed ${simple.duration}`)} at roughly ${usd(
          simple.median / simple.durationMonths,
        )} a month. The ${usd(moneyGap)} step to the moderate tier takes the implied hours from ${simple.hours} at ${usd(
          simple.hourlyMedian,
        )} to ${moderate.hours} at ${usd(moderate.hourlyMedian!)}.`,
      });
    } else {
      blocks.push({
        lead: "Simple tier.",
        body: `The ${usd(simple.median)} ${ctx.basis.median} ÷ ${usd(simple.hourlyMedian)} an hour = about ${
          simple.hours
        } hours — ${hourGap} fewer than the moderate tier's ${moderate.hours}, and ${usd(
          moneyGap,
        )} less.`,
      });
    }
  }

  /* 2 — the complexity step, decomposed into work and price. */
  if (complex?.hours && moderate.hours && complex.hourlyMedian && moderate.hourlyMedian) {
    const addedHours = complex.hours - moderate.hours;
    const workEffect = addedHours * moderate.hourlyMedian;
    const rateEffect = complex.hours * (complex.hourlyMedian - moderate.hourlyMedian);
    const parts = workEffect + rateEffect;
    const workShare = Math.round((workEffect / parts) * 100);
    const priceShare = 100 - workShare;
    const gap = complex.median - moderate.median;
    const opening = `${usd(moderate.median)} to ${usd(complex.median)} is ${aOrAn(usd(gap))} ${usd(gap)} step`;
    const workText = `${addedHours} more ${addedHours === 1 ? "hour" : "hours"} at ${usd(moderate.hourlyMedian)} is ${usd(workEffect)}`;
    const priceText = `raising the rate from ${usd(moderate.hourlyMedian)} to ${usd(complex.hourlyMedian)} on all ${complex.hours} hours adds ${usd(rateEffect)}`;
    const rounding =
      parts === gap ? "" : ` (the two parts come to ${usd(parts)} because the hours are rounded to whole numbers)`;
    blocks.push({
      lead: "Work against price.",
      body:
        addedHours <= 0
          ? `${opening} carried ${addedHours === 0 ? "mostly by price" : "by price, not work"}: the implied hours ${
              addedHours === 0
                ? `round to ${complex.hours} at both tiers`
                : `fall from ${moderate.hours} to ${complex.hours}`
            }, while the rate moves from ${usd(moderate.hourlyMedian)} to ${usd(complex.hourlyMedian)}.`
          : workShare >= 60
            ? `${opening}, mostly work: ${workText}, while ${priceText}. Work carries ${workShare}%${rounding}.`
            : priceShare >= 60
              ? `${opening} weighted toward price: ${workText}, but ${priceText}. Price carries ${priceShare}%${rounding}.`
              : `${opening} split between work and price: ${workText}, and ${priceText}. Work carries ${workShare}% and price ${priceShare}%${rounding}.`,
    });
  }

  /* 3 — the cost of using the wrong reference figure. */
  const above = ctx.neighborAbove;
  const below = ctx.neighborBelow;
  const nationalError = Math.abs(ctx.dollarsFromPeerMedian);
  if (above && below) {
    const overAbove = above.median - moderate.median;
    const underBelow = moderate.median - below.median;
    const worst = Math.max(overAbove, underBelow);
    const errorTail =
      worst < Math.max(50, moderate.median * 0.01)
        ? `, against at most ${usd(worst)} for the two neighbours`
        : `, ${Math.round(nationalError / worst)}x the larger neighbour error`;
    blocks.push({
      lead: "Borrowing the wrong figure.",
      body:
        nationalError > worst * 4
          ? `${below.name} (${usd(below.median)}) is ${usd(underBelow)} light, ${above.name} (${usd(
              above.median,
            )}) is ${usd(overAbove)} heavy — but the ${usd(
              ctx.peerMedian,
            )} ${ctx.basis.kind || "table "}midpoint is out by ${usd(nationalError)}${errorTail}.`
          : `Budgeting${ctx.basis.isTotal ? "" : ` ${ctx.basis.nouns}`} from ${below.name} (${usd(below.median)}) lands ${usd(underBelow)} under ${ctx.stateName}; from ${
              above.name
            } (${usd(above.median)}), ${usd(overAbove)} over; from the ${usd(ctx.peerMedian)} table midpoint, ${
              nationalError === 0 ? "the same figure" : `${usd(nationalError)} out`
            }.`,
    });
  } else {
    blocks.push({
      lead: "What using the wrong reference figure costs.",
      body: `${ctx.stateName} ends the ${tableOf(ctx, matterLabel)}, so one side has no neighbouring figure to borrow. The ${usd(
        ctx.peerMedian,
      )} midpoint of ${ALL_STATES_AND_DC} ${
        nationalError === 0
          ? `is the same figure as the ${usd(moderate.median)} ${ctx.basis.estimate} here.`
          : `is out by ${usd(nationalError)} against the ${usd(moderate.median)} ${ctx.basis.estimate} here.`
      }`,
    });
  }

  return blocks;
}


/**
 * The same comparative read, done separately at the simple and complex tiers.
 * A state's position, its neighbours and its implied workload all move between
 * tiers — and the two tiers answer different searches ("uncontested" versus
 * "contested"), so neither is served by the moderate-tier paragraphs alone.
 */
export function tierAnalysisSentences(
  ctx: StateCostContext,
  matterLabel: string,
  tierKey: "simple" | "complex",
): string[] {
  const tier = ctx.tiers[tierKey];
  const moderate = ctx.tiers.moderate!;
  if (!tier || !tier.rank) return [];
  const out: string[] = [];
  const where = `at the ${tierKey} tier`;
  const own = `The ${usd(tier.median)} ${ctx.basis.median}`;

  const gap = tier.median - tier.peerMedian;
  const pct = tier.peerMedian > 0 ? Math.abs(percentDiff(tier.median, tier.peerMedian)) : 0;
  const drift = tier.rank - ctx.rank;
  const midpointClause =
    Math.round(Math.abs(gap)) === 0
      ? `exactly on the ${usd(tier.peerMedian)} tier midpoint`
      : `${usd(Math.abs(gap))} (${pct}%) ${gap >= 0 ? "over" : "under"} the ${usd(tier.peerMedian)} tier midpoint`;

  if (drift === 0) {
    out.push(
      `${own} keeps ${ctx.stateName} ${ordinal(
        tier.rank,
      )} ${where}, the same place it holds on the headline figure, ${midpointClause}.`,
    );
  } else if (drift < 0) {
    out.push(
      `${own} puts ${ctx.stateName} ${ordinal(tier.rank)} of ${
        ctx.rankedOutOf
      } ${where}, ${Math.abs(drift)} up on its moderate position, and ${midpointClause}.`,
    );
  } else {
    out.push(
      `${own} drops ${ctx.stateName} to ${ordinal(tier.rank)} of ${
        ctx.rankedOutOf
      } ${where}, ${drift} below its moderate position and ${midpointClause}.`,
    );
  }

  if (tier.hours && tier.hourlyMedian) {
    const share = moderate.hours ? Math.round((tier.hours / moderate.hours) * 100) : null;
    out.push(
      share !== null
        ? `${tier.hours} implied hours at ${usd(tier.hourlyMedian)}: ${share}% of the moderate tier's ${
            moderate.hours
          }${tier.duration ? `, over ${tier.duration}` : ""}.`
        : `As lawyer time at its own ${usd(tier.hourlyMedian)} median rate, the figure would be ${tier.hours} hours.`,
    );
  }

  if (tier.neighborAbove && tier.neighborBelow) {
    const window = usd(tier.neighborAbove.median - tier.neighborBelow.median);
    out.push(
      `${tier.neighborAbove.name} (${usd(tier.neighborAbove.median)}) and ${tier.neighborBelow.name} (${usd(
        tier.neighborBelow.median,
      )}) bracket it — ${aOrAn(window)} ${window} window.`,
    );
  }
  if (tier.tiedStates.length > 0) {
    out.push(sameFigure(tier.tiedStates, tier.median, " at this tier"));
  }

  return out;
}

/**
 * How wide a state's own practice areas fan out, and how many of them place it
 * near the top or the bottom of their tables. Both describe the state rather
 * than this one matter type, and both differ state by state.
 */
export function stateShapeSentences(ctx: StateCostContext, matterLabel: string): string[] {
  const out: string[] = [];
  const { internalRatio, matterRankCounts, percentile, stateName } = ctx;

  if (internalRatio) {
    out.push(
      `Among the ${ctx.categoryCountInState} matter types compared by median estimate, the largest in ${stateName}, ${internalRatio.largest}, is ${internalRatio.own}x the smallest, ${internalRatio.smallest}, ${
        internalRatio.own === internalRatio.peer ? "the same as in" : `against ${internalRatio.peer}x for`
      } the typical state.`,
    );
  }

  if (matterRankCounts.total > 0) {
    const { top, bottom, total } = matterRankCounts;
    out.push(
      top === total
        ? `Every one of the ${total} matter types tracked for ${stateName} places it in the upper third of its table.`
        : bottom === total
          ? `All ${total} tracked matter types place ${stateName} in the lower third of their tables, the ${matterLabel} figure included.`
          : `Of the ${total} matter types tracked for ${stateName}, ${top || "none"} ${top > 1 ? "rank" : "ranks"} it in the upper third of the states, ${
              bottom || "none"
            } in the lower third and ${total - top - bottom || "none"} in between; ${aOrAn(matterLabel)} ${matterLabel} ranks it ${ordinal(ctx.rank)}.`,
    );
  }

  // A percentile is not a rank, and printing it against the rank denominator
  // produced impossible strings ("54th of 51"). State it as a percentile of the
  // tracked set, with the rank kept separate — the two answer different
  // questions and reading one as the other is what made the line nonsense.
  if (percentile > 0 && percentile < 100) {
    out.push(
      percentile >= 90
        ? `That places the ${matterLabel} figure in the ${ordinal(percentile)} percentile of ${ALL_STATES_AND_DC}.`
        : `In percentile terms it sits at the ${ordinal(percentile)} percentile of ${ALL_STATES_AND_DC}.`,
    );
  }

  return out;
}

/**
 * What it would take to move five places in either direction, named. The states
 * that would have to be passed differ per page, and so does the money involved,
 * which makes this a concrete way to say how tightly packed the table is where
 * this state sits.
 */
export function movementSentences(ctx: StateCostContext, matterLabel: string): string[] {
  const moderate = ctx.tiers.moderate!;
  const out: string[] = [];
  const { up, down } = ctx.fivePlaces;
  const nearest = (n: number, side: "above" | "below") =>
    n === 1 ? `the nearest state ${side}` : `the ${n} nearest states ${side}`;

  if (up.length > 0) {
    const target = up[0]!;
    const upNames = joinList(up.map((state) => state.name));
    out.push(
      `Passing ${nearest(up.length, "above")} (${upNames}) takes an increase of more than ${usd(
        target.median - moderate.median,
      )} on the ${usd(moderate.median)} ${ctx.basis.estimate} here.`,
    );
  } else {
    out.push(
      `There is nothing above ${ctx.stateName} to climb past: ${usd(
        moderate.median,
      )} is the highest median ${measured(ctx, matterLabel)} among the tracked states.`,
    );
  }

  if (down.length > 0) {
    const downNames = joinList(down.map((state) => state.name));
    out.push(
      `Passing under ${nearest(down.length, "below")} (${downNames}) takes a fall of more than ${usd(
        moderate.median - down[down.length - 1]!.median,
      )}.`,
    );
  } else {
    out.push(
      `There is nothing below: ${usd(moderate.median)} is the lowest median ${measured(ctx, matterLabel)} among the tracked states.`,
    );
  }

  if (ctx.tableEnds && ctx.tableEnds.top.name !== ctx.stateName && ctx.tableEnds.bottom.name !== ctx.stateName) {
    const { top, bottom } = ctx.tableEnds;
    const toTop = top.median - moderate.median;
    const fromBottom = moderate.median - bottom.median;
    out.push(
      `${toTop === 0 ? "Level with" : `${usd(toTop)} short of`} ${top.name} (${usd(top.median)}), ${
        fromBottom === 0 ? "level with" : `${usd(fromBottom)} clear of`
      } ${bottom.name} (${usd(bottom.median)}).`,
    );
  }

  return out;
}

/**
 * Reads a specific outside figure — the table midpoint — against this state's
 * own band and rate, so the page shows what a number from somewhere else means
 * here rather than only what this state records.
 */
export function calibrationSentence(ctx: StateCostContext): string | null {
  const moderate = ctx.tiers.moderate!;
  if (!moderate.hourlyMedian || moderate.high <= moderate.low || ctx.peerMedian === moderate.median) return null;
  const position = Math.round(
    ((ctx.peerMedian - moderate.low) / (moderate.high - moderate.low)) * 100,
  );
  const hoursAtPeer = Math.round(ctx.peerMedian / moderate.hourlyMedian);
  const local = `the ${ctx.stateName} ${ctx.basis.median}`;

  if (position < 0) {
    return `The ${usd(ctx.peerMedian)} table midpoint falls below the ${usd(
      moderate.low,
    )} floor of the ${ctx.stateName} band entirely.`;
  }
  if (position > 100) {
    return `The ${usd(ctx.peerMedian)} table midpoint sits above the ${usd(
      moderate.high,
    )} ceiling estimated for ${ctx.stateName}.`;
  }
  const height =
    ctx.peerMedian === moderate.high ? "at the top of" : ctx.peerMedian === moderate.low ? "at the bottom of" : `${position}% of the way up`;
  return `The ${usd(ctx.peerMedian)} table midpoint sits ${height} the ${usd(moderate.low)}–${usd(moderate.high)} band. At ${usd(moderate.hourlyMedian)} an hour it comes to ${hoursAtPeer} hours, ${
    hoursAtPeer === moderate.hours ? `the same as ${local}` : `against ${moderate.hours} for ${local}`
  }.`;
}


/**
 * Implied hours give a third ordering of the same 51 rows, and it agrees with
 * neither the cost ranking nor the rate ranking: a state can be mid-table on
 * money and near the top on the amount of work its figures imply.
 */
export function hoursRankSentence(ctx: StateCostContext): string | null {
  const moderate = ctx.tiers.moderate!;
  if (ctx.hoursRank === null || !moderate.hours) return null;
  const vsCost = ctx.hoursRank - ctx.rank;
  const level =
    ctx.hoursTied === 0 ? "" : `, level with ${ctx.hoursTied} other ${ctx.hoursTied === 1 ? "state" : "states"}`;
  const lead = `By implied hours ${ctx.stateName} is ${ordinal(ctx.hoursRank)} of ${ctx.ratedOutOf} at ${moderate.hours} hours${level}`;

  const onCost = onTotal(ctx, "cost");
  if (vsCost < 0) return `${lead}, ${countPlaces(Math.abs(vsCost))} above its ${ctx.basis.noun} rank of ${ordinal(ctx.rank)}.`;
  if (vsCost === 0) return `${lead}, the same place it holds on ${onCost}.`;
  return `${lead}, ${countPlaces(vsCost)} below its ${ordinal(ctx.rank)} on ${onCost}.`;
}

/**
 * Cluster density at the simple and complex tiers, which is not the same as at
 * the moderate tier — a state can be alone on straightforward matters and in a
 * crowd on contested ones.
 */
export function tierClusterSentence(
  ctx: StateCostContext,
  tierKey: "simple" | "complex",
): string | null {
  const tier = ctx.tiers[tierKey];
  if (!tier) return null;
  const label = tierKey === "simple" ? "simple" : "complex";
  const moderateCluster = ctx.clusterPeers.length;

  if (tier.clusterCount === 0) {
    return `Nothing else sits within three percent of the ${usd(tier.median)} here, ${
      moderateCluster === 0 ? "and the same is true" : `against ${moderateCluster}`
    } at the moderate tier.`;
  }
  const one = tier.clusterCount === 1;
  if (tier.clusterCount > moderateCluster) {
    return `${countStates(tier.clusterCount)} ${haveVerb(tier.clusterCount)} a ${label}-tier median within three percent of ${usd(
      tier.median,
    )}, ${
      moderateCluster === 0
        ? "while no state is that close at the moderate tier"
        : `denser than the ${moderateCluster} around the moderate tier`
    }.`;
  }
  return `${countStates(tier.clusterCount)} ${one ? "sits" : "sit"} within three percent of the ${usd(
    tier.median,
  )} here, against ${moderateCluster} at the moderate tier.`;
}

/**
 * Two further calculations: what each end of the band buys in time, and how
 * many straightforward matters one contested matter is worth at this state's
 * own recorded rates.
 */
export function extraCalculations(ctx: StateCostContext, matterLabel: string): CalculationBlock[] {
  const simple = ctx.tiers.simple;
  const moderate = ctx.tiers.moderate!;
  const complex = ctx.tiers.complex;
  const out: CalculationBlock[] = [];

  if (moderate.hourlyMedian && moderate.durationMonths) {
    const lowHours = Math.round(moderate.low / moderate.hourlyMedian);
    const highHours = Math.round(moderate.high / moderate.hourlyMedian);
    out.push({
      lead: "Both ends, in time.",
      body: `${usd(moderate.low)} is ${lowHours} hours at ${usd(
        moderate.hourlyMedian,
      )}; ${usd(moderate.high)} is ${highHours}. At ${durationBasis(
        moderate,
      )} assumed for a moderate ${matterLabel}, that is ${Math.round(
        lowHours / moderate.durationMonths,
      )} to ${Math.round(highHours / moderate.durationMonths)} hours a month.`,
    });
  }

  if (simple && complex && simple.median > 0 && simple.hours && complex.hours) {
    const count = oneDecimal(complex.median / simple.median);
    const factor = oneDecimal(complex.hours / simple.hours);
    out.push({
      lead: "Complex tier against simple tier.",
      body: `At ${ctx.stateName}'s own estimates, ${usd(
        complex.median,
      )} buys ${count} matters at the ${usd(simple.median)} simple median — or, counted in time, ${
        complex.hours
      } implied hours against ${simple.hours}, a factor of ${factor}.`,
    });
  }

  return out;
}
