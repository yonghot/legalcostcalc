import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import costsSeed from "@/data/seed/costs.json";
import { renderPage } from "./helpers/render";
import { PAGES, collect, money, ord, pageKey, usd, wordsOf, type Page } from "./helpers/k4a-oracle";
import type { CostComparisonResult, LegalCostData } from "@/lib/types";
import type { CategoryComparisonResult } from "@/lib/hooks/use-compare-costs";

const compareState = vi.hoisted(() => ({
  stateResult: null as unknown,
  categoryResult: null as unknown,
}));

vi.mock("@/lib/hooks/use-compare-costs", () => ({
  useCompareCosts: () => ({
    loading: false,
    error: null,
    stateResult: compareState.stateResult,
    categoryResult: compareState.categoryResult,
    compareStates: () => {},
    compareCategories: () => {},
    reset: () => {},
  }),
}));

import StateCategoryPage from "@/app/[state]/[slug]/page";
import StateHubPage from "@/app/[state]/page";
import CategoryHubPage from "@/app/category/[category]/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";
import UpdatesPage from "@/app/updates/page";
import { GET as statisticsCsv } from "@/app/legal-cost-statistics/data.csv/route";
import { GET as statisticsJson } from "@/app/legal-cost-statistics/data.json/route";
import { CostResult } from "@/components/calculator/cost-result";
import { CompareTool } from "@/components/compare/compare-tool";
import { casePhrase } from "@/lib/constants/case-words";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { pageNextSteps } from "@/lib/next-steps-server";
import { getCostForPage } from "@/lib/services/cost-service";
import { buildBenchmarkSynthesis } from "@/lib/seo/geo";
import { stateHubFigures } from "@/lib/seo/hub-figures";
import {
  calculationBlocks,
  hoursRankSentence,
  rankSentence,
  rateGroupSentences,
  tierClusterSentence,
} from "@/lib/seo/state-context";
import { buildStatisticsAggregate } from "@/lib/seo/statistics";

interface SeedRow {
  category: string;
  state_code: string;
  complexity: string;
  cost_median: number;
  hourly_rate_median: number | null;
}

const SEED = costsSeed as unknown as SeedRow[];
const PI = "personal-injury";
const RE = "real-estate";
const table = (category: string, tier = "moderate") => SEED.filter((r) => r.category === category && r.complexity === tier);
const row = (code: string, category: string, tier = "moderate") => table(category, tier).find((r) => r.state_code === code)!;
const middle = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(half)]! : (sorted[half - 1]! + sorted[half]!) / 2;
};
const midpoint = (category: string) => middle(table(category).map((r) => r.cost_median));

/** Percent from the midpoint, half away from zero: one number for every place that prints it. */
const signedPercent = (value: number, base: number) => {
  const size = Math.round((Math.abs(value - base) / base) * 100);
  return value < base && size > 0 ? -size : size;
};

const visible = (html: string) =>
  html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:)])/g, "$1");

const slugOf = (code: string) => STATES.find((s) => s.code === code)!.slug;
const pageText = async (p: Pick<Page, "code" | "category">) =>
  visible(await renderPage(StateCategoryPage, { state: slugOf(p.code), slug: `${p.category}-cost` }));

const moderateOf = async (code: string, category: string): Promise<LegalCostData> =>
  (await getCostForPage(category, code)).find((r) => r.complexity === "moderate")!;

const card = async (code: string, category: string) =>
  visible(
    renderToStaticMarkup(
      createElement(CostResult, {
        results: [await moderateOf(code, category)],
        stateName: STATES.find((s) => s.code === code)!.name,
        categoryName: CATEGORY_MAP.get(category)!.displayName,
        categorySlug: category,
        stateCode: code,
        stateSlug: slugOf(code),
        monetizationDisabled: true,
      }),
    ),
  );

describe("the calculator result says what its dollar figures cover", () => {
  it("labels a personal injury result as case expenses, never as a total cost", async () => {
    const html = await card("TX", PI);
    expect(html).toContain("Personal Injury Case Expenses in Texas");
    expect(html).toContain("Estimated Case Expenses (attorney fee not included)");
    expect(html).not.toMatch(/total cost/i);
  });

  it("labels a closing result as attorney fees, never as a total cost", async () => {
    const html = await card("TX", RE);
    expect(html).toContain("Real Estate Closing Attorney Fees in Texas");
    expect(html).toContain("Estimated Attorney Fees (not total closing costs)");
    expect(html).not.toMatch(/estimated total cost/i);
  });

  it("keeps the total-cost label for the matters whose figures are totals", async () => {
    for (const { slug, displayName } of CATEGORIES.filter((c) => c.slug !== PI && c.slug !== RE)) {
      const html = await card("TX", slug);
      expect(html, slug).toContain(`${displayName} Cost in Texas`);
      expect(html, slug).toContain("Estimated Total Cost");
    }
  });

  it("labels the schedule of cases on the state page the same way", async () => {
    expect(await pageText({ code: "TX", category: PI })).toContain("Estimated Personal Injury Case Expenses by case, median");
    expect(await pageText({ code: "TX", category: RE })).toContain("Estimated Real Estate Closing Attorney Fees by case, median");
    expect(await pageText({ code: "TX", category: "divorce" })).toContain("Estimated Divorce Cost by case, median");
  });
});

describe("the comparison tool never shows a zero rate or compares unlike figures", () => {
  const NO_DIFFERENCE = "No difference is shown because the two figures do not cover the same thing.";

  beforeEach(() => {
    compareState.stateResult = null;
    compareState.categoryResult = null;
  });

  const tool = () => visible(renderToStaticMarkup(createElement(CompareTool)));

  const byCategory = async (code: string, slugs: [string, string]) => {
    compareState.categoryResult = {
      state: code,
      stateName: STATES.find((s) => s.code === code)!.name,
      categories: await Promise.all(
        slugs.map(async (slug) => ({
          category: slug,
          categoryName: CATEGORY_MAP.get(slug)!.displayName,
          costs: await getCostForPage(slug, code),
        })),
      ),
    } satisfies CategoryComparisonResult;
    return tool();
  };

  const byState = async (slug: string, codes: [string, string]) => {
    compareState.stateResult = {
      category: slug,
      states: await Promise.all(
        codes.map(async (code) => ({
          stateCode: code,
          stateName: STATES.find((s) => s.code === code)!.name,
          costs: await getCostForPage(slug, code),
        })),
      ),
    } satisfies CostComparisonResult;
    return tool();
  };

  it.each(CATEGORIES.map((c) => c.slug))("%s in two states: no $0 rate, and the difference is shown", async (slug) => {
    const html = await byState(slug, ["TX", "CA"]);
    expect(html).not.toMatch(/\$0\b/);
    expect(html).not.toContain(NO_DIFFERENCE);
    const [a, b] = [row("TX", slug).cost_median, row("CA", slug).cost_median];
    const word = b > a ? "more" : "less";
    expect(html).toContain(`California costs ${usd(Math.abs(b - a))} ${word} than Texas (${Math.abs(signedPercent(b, a))}% ${word}).`);
  });

  it("names what a personal injury comparison covers and where the attorney's fee is", async () => {
    const html = await byState(PI, ["TX", "CA"]);
    const { low, high } = (await moderateOf("TX", PI)).contingencyFee!;
    expect(html).toContain("Personal Injury Case Expenses Comparison");
    expect(html).toContain(`Case expenses only. The attorney's fee is separate: ${low}%–${high}% of any recovery.`);
    expect(await byState(RE, ["TX", "CA"])).toContain("Real Estate Closing Attorney Fees Comparison");
    expect(await byState("divorce", ["TX", "CA"])).toContain("Divorce Cost Comparison");
  });

  const unlike = CATEGORIES.map((c) => c.slug).flatMap((slug) => [
    ...(slug === PI ? [] : [[PI, slug]]),
    ...(slug === PI || slug === RE ? [] : [[RE, slug]]),
  ]) as [string, string][];

  it.each(unlike)(
    "%s against %s: both sides are shown, no difference is computed",
    async (partial, slug) => {
      for (const pair of [[partial, slug], [slug, partial]] as [string, string][]) {
        const html = await byCategory("TX", pair);
        expect(html).toContain(partial === PI ? "Personal Injury (case expenses)" : "Real Estate Closing (attorney fees)");
        expect(html).toContain(usd(row("TX", partial).cost_median));
        expect(html).toContain(usd(row("TX", slug).cost_median));
        expect(html.split(NO_DIFFERENCE)).toHaveLength(2);
        expect(html).not.toMatch(/\$0\b/);
        expect(html).not.toMatch(/ costs \$[\d,]+ (more|less) than /);
      }
    },
  );

  it("still computes the difference between two matters billed by the hour", async () => {
    const html = await byCategory("TX", ["divorce", "dui"]);
    expect(html).not.toContain(NO_DIFFERENCE);
    const percent = signedPercent(row("TX", "dui").cost_median, row("TX", "divorce").cost_median);
    expect(html).toMatch(new RegExp(` costs \\$[\\d,]+ (more|less) than Divorce \\(${Math.abs(percent)}% \\1\\)\\.`));
  });
});

describe("one difference from the midpoint, one percentage", () => {
  it("the page sentence, the page table, the worked example and the state hub agree on every page", () => {
    const wrong = collect((p) => {
      const own = row(p.code, p.category).cost_median;
      const mid = midpoint(p.category);
      const expected = signedPercent(own, mid);
      const signed = { above: 1, at: 0, below: -1 }[p.ctx.direction] * p.ctx.vsPeerPercent;
      const inTable = p.ctx.categoryTable.find((r) => r.name === CATEGORY_MAP.get(p.category)!.displayName)!.vsMidpointPercent;
      const inHub = stateHubFigures(p.code).find((r) => r.categorySlug === p.category)!.vsMidpointPercent;
      const synthesis = buildBenchmarkSynthesis({
        categoryDisplayName: CATEGORY_MAP.get(p.category)!.displayName,
        stateName: p.state,
        localMedian: own,
        nationalAverage: mid,
        baselineKind: "midpoint",
      } as Parameters<typeof buildBenchmarkSynthesis>[0]);
      const printed = synthesis?.match(/runs (\d+)% (above|below)/);
      const inExample = printed ? Number(printed[1]) * (printed[2] === "below" ? -1 : 1) : null;
      const out: string[] = [];
      if (signed !== expected) out.push(`sentence ${signed}, expected ${expected}`);
      if (inTable !== expected) out.push(`table ${inTable}, expected ${expected}`);
      if (inHub !== expected) out.push(`hub ${inHub}, expected ${expected}`);
      if (inExample !== null && inExample !== expected) out.push(`worked example ${inExample}, expected ${expected}`);
      return out;
    });
    expect(wrong).toEqual([]);
  });

  it("prints that percentage on a page where the two roundings used to differ", async () => {
    const halves = PAGES.filter((p) => {
      const exact = ((row(p.code, p.category).cost_median - midpoint(p.category)) / midpoint(p.category)) * 100;
      return exact < 0 && Math.round(exact) !== -Math.round(-exact);
    });
    expect(halves.length).toBeGreaterThan(0);
    for (const p of halves.slice(0, 3)) {
      const size = Math.abs(signedPercent(row(p.code, p.category).cost_median, midpoint(p.category)));
      const html = await pageText(p);
      expect(html, pageKey(p)).toContain(`runs ${size}% below the ${usd(midpoint(p.category))} midpoint`);
      expect(html, pageKey(p)).toContain(`−${size}%`);
      expect(html, pageKey(p)).not.toContain(`−${size - 1}% `);
    }
  });
});

describe("statistics never put case expenses in order with the other matters", () => {
  const aggregate = buildStatisticsAggregate();
  const others = aggregate.categoryRows.filter((r) => r.categorySlug !== PI);
  const top = others.reduce((a, b) => (b.nationalAverage > a.nationalAverage ? b : a));
  const bottom = others.reduce((a, b) => (b.nationalAverage < a.nationalAverage ? b : a));

  it("the headline and the findings rank the seven other matter types", () => {
    expect(aggregate.headline.categorySlug).toBe(top.categorySlug);
    const text = aggregate.findings.join(" ");
    expect(text).toContain(
      `${top.categoryDisplayName} has the highest average state median of the 7 matter types other than personal injury: ${usd(top.nationalAverage)}`,
    );
    expect(text).toContain(
      `${bottom.categoryDisplayName} has the lowest average state median of the 7 matter types other than personal injury: ${usd(bottom.nationalAverage)}`,
    );
    expect(text).not.toMatch(/average state median of the 8 matter types/);
  });

  it("the page, its dataset schema and its downloads say what each figure covers", async () => {
    const html = await renderPage(StatisticsPage);
    expect(visible(html)).toContain(
      "the highest average of the 7 matter types other than personal injury, whose figures are case expenses only",
    );
    const dataset = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map((m) => JSON.parse(m[1]!) as { "@type"?: string; variableMeasured?: { name: string }[] })
      .find((d) => d["@type"] === "Dataset")!;
    const measured = dataset.variableMeasured!.map((v) => v.name);
    expect(measured).toContain("Average state median Personal Injury case expenses");
    expect(measured).toContain("Average state median Real Estate Closing attorney fees");
    expect(measured).toContain("Average state median Divorce cost");

    const json = (await (await statisticsJson()).json()) as {
      averageDefinition: string;
      categories: { slug?: string; category?: string; figuresCover: string }[];
    };
    const covers = new Map(json.categories.map((c) => [c.slug ?? c.category, c.figuresCover]));
    expect(covers.get(PI)).toBe("case expenses");
    expect(covers.get(RE)).toBe("attorney fees");
    expect([...covers.values()].filter((v) => v === "total cost")).toHaveLength(6);
    expect(json.averageDefinition).toContain("not attorney fees");
    expect(json.averageDefinition).toContain("not total closing costs");

    const [header, ...lines] = (await (await statisticsCsv()).text()).trim().split("\n");
    const at = (name: string) => header!.split(",").indexOf(name);
    expect(at("figures_cover")).toBeGreaterThan(0);
    for (const line of lines) {
      const cells = line.split(",");
      const stat = aggregate.categoryRows.find((r) => r.categorySlug === cells[0])!;
      expect(cells[at("figures_cover")]).toBe(covers.get(stat.categorySlug));
      expect(Number(cells[at("other_states_at_highest_median")])).toBe(stat.highestState.tiedWith);
      expect(Number(cells[at("other_states_at_lowest_median")])).toBe(stat.lowestState.tiedWith);
    }
  });
});

describe("a closing's figures are called attorney fees where they are stated", () => {
  it("in the direct answer, the FAQ and the worked example", async () => {
    const html = await pageText({ code: "TX", category: RE });
    const median = usd(row("TX", RE).cost_median);
    expect(html).toContain(`Attorney fees for a real estate closing in Texas have a median estimate of ${median}`);
    expect(html).toContain(`The median attorney-fee estimate is ${median}`);
    expect(html).toContain(`At ${median}, the median real estate closing attorney fee in Texas`);
    expect(html).not.toMatch(/closing in Texas has a median cost/);
    expect(html).not.toMatch(/median real estate closing cost/);
  });

  it("on the matter page and its chart, while divorce keeps the word cost", async () => {
    const closing = visible(await renderPage(CategoryHubPage, { category: RE }));
    expect(closing).toContain("Compare estimated real estate closing attorney fees across");
    expect(closing).toContain("Which states have the highest and lowest attorney fees for a real estate closing?");
    expect(closing).toMatch(/a median attorney fee estimate of \$/);
    const injury = visible(await renderPage(CategoryHubPage, { category: PI }));
    expect(injury).toContain("Compare estimated personal injury case expenses across");
    expect(visible(await renderPage(CategoryHubPage, { category: "divorce" }))).toContain("Compare estimated divorce costs across");
  });

  it("no sentence on any closing page calls the figure a total cost or a closing cost total", () => {
    const wrong = collect((p) =>
      p.category !== RE
        ? []
        : [rankSentence(p.ctx, p.label), hoursRankSentence(p.ctx) ?? "", ...rateGroupSentences(p.ctx, p.label)].filter((s) =>
            /\b(?:total |closing )cost\b|\bon cost\b|\bcost rank\b/.test(s),
          ),
    );
    expect(wrong).toEqual([]);
  });
});

describe("implied hours are ranked as printed", () => {
  const hoursOf = (r: SeedRow) => Math.round(r.cost_median / r.hourly_rate_median!);

  it("states showing the same number of hours share a rank, and the sentence says how many", () => {
    let tied = 0;
    const wrong = collect((p) => {
      const sentence = hoursRankSentence(p.ctx);
      if (!sentence) return row(p.code, p.category).hourly_rate_median ? ["no hours sentence"] : [];
      const all = table(p.category).filter((r) => r.hourly_rate_median);
      const own = hoursOf(row(p.code, p.category));
      const rank = 1 + all.filter((r) => hoursOf(r) > own).length;
      const level = all.filter((r) => hoursOf(r) === own).length - 1;
      if (level > 0) tied += 1;
      const lead = `is ${ord(rank)} of 51 at ${own} hours`;
      const tail = level === 0 ? "" : `, level with ${level} other ${level === 1 ? "state" : "states"}`;
      const out: string[] = [];
      if (!sentence.includes(`${lead}${tail},`)) out.push(`${sentence} (expected "${lead}${tail},")`);
      if (level === 0 && sentence.includes("level with")) out.push(`invented tie: ${sentence}`);
      return out;
    });
    expect(wrong).toEqual([]);
    expect(tied).toBeGreaterThan(200);
  });

  it("a step whose rounded hours do not move is not described as extra work, nor as price alone", () => {
    const flat = PAGES.filter((p) => {
      const [m, c] = [row(p.code, p.category), row(p.code, p.category, "complex")];
      return m.hourly_rate_median && c.hourly_rate_median && hoursOf(m) === hoursOf(c);
    });
    expect(flat.map(pageKey).sort()).toEqual(
      ["Idaho/bankruptcy", "Kansas/bankruptcy", "Oklahoma/bankruptcy", "Pennsylvania/bankruptcy", "Texas/bankruptcy"].sort(),
    );
    for (const p of flat) {
      const text = calculationBlocks(p.ctx, p.label).map((b) => `${b.lead} ${b.body}`).join(" ");
      const hours = hoursOf(row(p.code, p.category));
      expect(text, pageKey(p)).toContain(`carried mostly by price: the implied hours round to ${hours} at both tiers`);
      expect(text, pageKey(p)).not.toMatch(/not work|stay at/);
    }
  });
});

describe("next steps and nearby-state sentences compare real figures", () => {
  it("the other state's median is stated, and equal medians are called equal", () => {
    let equal = 0;
    const wrong = PAGES.flatMap((p) => {
      const own = row(p.code, p.category).cost_median;
      const step = pageNextSteps({
        stateCode: p.code,
        stateSlug: slugOf(p.code),
        stateName: p.state,
        categorySlug: p.category,
        categoryName: CATEGORY_MAP.get(p.category)!.displayName,
        moderateMedian: own,
      }).find((s) => s.id === "state_compare");
      if (!step) return [];
      const otherCode = STATES.find((s) => step.href.startsWith(`/${s.slug}/`))!.code;
      const theirs = row(otherCode, p.category).cost_median;
      const { median } = wordsOf(p.category);
      const inCase = casePhrase(p.category, "moderate");
      if (/differs/.test(step.hint)) return [`${pageKey(p)}: ${step.hint}`];
      if (own === theirs) {
        equal += 1;
        return step.hint === `Both have ${/^[aeiou]/.test(median) ? "an" : "a"} ${median} of ${usd(own)} ${inCase}.` ? [] : [`${pageKey(p)}: ${step.hint}`];
      }
      return step.hint.startsWith(`The ${median} ${inCase} is ${usd(own)} in `) && step.hint.includes(usd(theirs))
        ? []
        : [`${pageKey(p)}: ${step.hint}`];
    });
    expect(wrong).toEqual([]);
    expect(equal).toBeGreaterThan(0);
  });

  it("the rate sentence names the cost neighbours or leaves them out, and never points at an unnamed pairing", () => {
    let named = 0;
    const wrong = collect((p) => {
      const text = rateGroupSentences(p.ctx, p.label).join(" ");
      if (/not the [^.]* pairing/.test(text)) return [text];
      const pair = text.match(/ it sits between ([A-Z][A-Za-z ]+?) and ([A-Z][A-Za-z ]+?)\./);
      if (!pair) return [];
      named += 1;
      const own = row(p.code, p.category).cost_median;
      const costs = table(p.category).map((r) => r.cost_median);
      const next = Math.min(...costs.filter((c) => c > own));
      const previous = Math.max(...costs.filter((c) => c < own));
      const at = (name: string) => row(STATES.find((s) => s.name === name)!.code, p.category).cost_median;
      return at(pair[1]!) === next && at(pair[2]!) === previous ? [] : [text];
    });
    expect(wrong).toEqual([]);
    expect(named).toBeGreaterThan(100);
  });

  it("a comparison with an empty moderate cluster reads as words, not as zero", () => {
    let empty = 0;
    const wrong = collect((p) =>
      (["simple", "complex"] as const).flatMap((tier) => {
        const sentence = tierClusterSentence(p.ctx, tier) ?? "";
        if (p.ctx.clusterPeers.length === 0) empty += 1;
        return /\b(?:against|than the) 0\b/.test(sentence) ? [sentence] : [];
      }),
    );
    expect(wrong).toEqual([]);
    expect(empty).toBeGreaterThan(0);
  });
});

describe("page details that depend on the state or the matter", () => {
  it("a personal injury page has no hourly rows or columns to leave blank", async () => {
    const injury = await pageText({ code: "TX", category: PI });
    expect(injury).toContain("Range and timeline");
    expect(injury).not.toMatch(/Hours, range and timeline|Hourly median|lawyer time \d/);
    const divorce = await pageText({ code: "TX", category: "divorce" });
    expect(divorce).toContain("Hours, range and timeline");
    expect(divorce).toMatch(/Hourly median \$/);
  });

  it("the District of Columbia is not called one of the other states", async () => {
    for (const { slug } of CATEGORIES) {
      const html = await pageText({ code: "DC", category: slug });
      expect(html, slug).not.toMatch(/any other state|in Other States/);
    }
    expect(await pageText({ code: "TX", category: "divorce" })).toContain("Divorce Cost in Other States");
  });

  it("/updates describes the personal injury change as it is on the site", async () => {
    const html = visible(await renderPage(UpdatesPage));
    expect(html).toContain("sentences that rank matter types by amount now leave personal injury out");
    expect(html).toContain("Tables and charts still list it, marked as case expenses.");
    expect(html).not.toMatch(/no longer put in cost order/);
  });
});

describe("estimates do not record anything", () => {
  const ALLOWED = /recording fees?|medical records?|records requests?|records and (?:experts|bills)|records, experts|(?:court|public|criminal|police) records?|record (?:sealing|expungement)|records and a police report|title search(?:,| and) recording/gi;
  const claims = (text: string) => [...text.replace(ALLOWED, " ").matchAll(/.{0,40}\b(?:records?|recording)\b.{0,40}/gi)].map((m) => m[0]);

  it.each(CATEGORIES.map((c) => c.slug))("no %s page says a state or an estimate records a figure", async (category) => {
    const wrong: string[] = [];
    const pages = PAGES.filter((p) => p.category === category);
    expect(pages).toHaveLength(STATES.length);
    for (const p of pages) wrong.push(...claims(await pageText(p)).map((c) => `${pageKey(p)}: ${c}`));
    expect(wrong.slice(0, 20)).toEqual([]);
  });

  it("no state hub, category hub or statistics text says it either", async () => {
    const wrong: string[] = [];
    for (const s of STATES) wrong.push(...claims(visible(await renderPage(StateHubPage, { state: s.slug }))).map((c) => `${s.slug}: ${c}`));
    for (const c of CATEGORIES) {
      wrong.push(...claims(visible(await renderPage(CategoryHubPage, { category: c.slug }))).map((x) => `${c.slug}: ${x}`));
    }
    wrong.push(...claims(visible(await renderPage(StatisticsPage))).map((c) => `statistics: ${c}`));
    expect(wrong.slice(0, 20)).toEqual([]);
  });

  it("the matcher catches the retired wording and leaves fee names alone", () => {
    expect(claims("Tennessee records the same $1,250 at this tier.")).toHaveLength(1);
    expect(claims("with 3 states recording a lower median still")).toHaveLength(1);
    expect(claims("Recording fees ($50-$150) and medical records and bills")).toEqual([]);
    expect(money("$1,250")).toBe(1250);
  });
});
