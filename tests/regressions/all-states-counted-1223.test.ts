import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import costsSeed from "@/data/seed/costs.json";
import { renderPage, setPathname } from "./helpers/render";
import { NAME_RE, PAGES, collect, money, nameToCode, pageKey, usd, type Page } from "./helpers/k4a-oracle";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import StateHubPage from "@/app/[state]/page";
import CategoryHubPage from "@/app/category/[category]/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";
import ComparePage from "@/app/compare/page";
import GuidePage from "@/app/how-legal-fees-work/page";
import SettlementPage from "@/app/settlement-estimator/page";
import EmbedPage from "@/app/embed/[state]/[slug]/page";
import UpdatesPage from "@/app/updates/page";
import { GET as statisticsJson } from "@/app/legal-cost-statistics/data.json/route";
import { SiteChrome } from "@/components/layout/site-chrome";
import { CATEGORIES } from "@/lib/constants/categories";
import { DISCLAIMER_TEXT } from "@/lib/constants/disclaimer";
import { durationNote } from "@/lib/constants/divorce-timing";
import { SETTLEMENT_CONTINGENCY_FIGURE } from "@/lib/constants/figures";
import { STATES } from "@/lib/constants/states";
import { INDEXED_PAGES, isIndexable } from "@/lib/index-policy";
import { PAGE_INDEX, getNationalMidpoint } from "@/lib/page-index";
import { getDivorceFacts } from "@/lib/services/divorce-court-facts-service";
import { buildStatisticsAggregate } from "@/lib/seo/statistics";
import {
  assumptionItems,
  buildStateCostContext,
  calculationBlocks,
  categoryMixSentence,
  clusterSentence,
  movementSentences,
  neighborSentence,
  overlapSentence,
  rateGroupSentences,
  sensitivitySentence,
  stateShapeSentences,
  tierAnalysisSentences,
} from "@/lib/seo/state-context";
import { buildStateFaq } from "@/lib/seo/state-faq";
import { joinList, lowerKeepAcronyms } from "@/lib/utils/format";

interface SeedRow {
  category: string;
  state_code: string;
  complexity: string;
  cost_low: number;
  cost_median: number;
  cost_high: number;
  hourly_rate_median: number | null;
}

const SEED = costsSeed as unknown as SeedRow[];
const PI = "personal-injury";
const ALL = "all 50 states and DC";

const table = (category: string, tier = "moderate") => SEED.filter((r) => r.category === category && r.complexity === tier);
const row = (code: string, category: string, tier = "moderate") => table(category, tier).find((r) => r.state_code === code)!;
const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
const middle = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(half)]! : (sorted[half - 1]! + sorted[half]!) / 2;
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
const names = (text: string) => [...text.matchAll(new RegExp(NAME_RE, "g"))].map((m) => m[1]!);
const codes = (list: readonly string[]) => list.map((n) => nameToCode.get(n)!).sort();
const linked = new Set(INDEXED_PAGES.map((p) => p.path));
const spokeLinks = (html: string) => [...html.matchAll(/href="(\/[a-z-]+\/[a-z-]+-cost)"/g)].map((m) => m[1]!);
const bodyRows = (html: string) => [...html.match(/<tbody[\s\S]*?<\/tbody>/)![0].matchAll(/<tr\b[\s\S]*?<\/tr>/g)].map((m) => m[0]).filter((tr) => tr.includes('scope="row"'));

describe("every state counts in every published statistic", () => {
  const { categoryRows, totalDataPoints } = buildStatisticsAggregate();

  it.each(CATEGORIES.map((c) => c.slug))("%s: average, midpoint, highest and lowest cover all 51 rows", (slug) => {
    const medians = table(slug).map((r) => r.cost_median);
    const stat = categoryRows.find((r) => r.categorySlug === slug)!;
    expect(medians).toHaveLength(51);
    expect(stat.stateCount).toBe(51);
    expect(stat.nationalAverage).toBe(Math.round(mean(medians)));
    expect(getNationalMidpoint(slug)).toBe(middle(medians));
    expect(stat.highestState.median).toBe(Math.max(...medians));
    expect(stat.lowestState.median).toBe(Math.min(...medians));
    expect(stat.highestState.tiedWith).toBe(medians.filter((m) => m === Math.max(...medians)).length - 1);
    expect(stat.lowestState.tiedWith).toBe(medians.filter((m) => m === Math.min(...medians)).length - 1);
  });

  it("the statistics page counts 408 estimates, and every cost page is ranked out of 51", () => {
    expect(totalDataPoints).toBe(408);
    const wrong = STATES.flatMap((s) =>
      CATEGORIES.flatMap((c) => {
        const ctx = buildStateCostContext(s.code, c.slug);
        const own = row(s.code, c.slug).cost_median;
        const rank = 1 + table(c.slug).filter((r) => r.cost_median > own).length;
        return ctx?.rankedOutOf === 51 && ctx.rank === rank ? [] : [`${s.slug}/${c.slug}: ${ctx?.rank} of ${ctx?.rankedOutOf}`];
      }),
    );
    expect(wrong).toEqual([]);
  });

  it("no surface says that a state was left out, or that only some states have estimates", async () => {
    const surfaces: Array<[string, string]> = [
      ["statistics", visible(await renderPage(StatisticsPage))],
      ["statistics JSON-LD", await renderPage(StatisticsPage)],
      ["compare", visible(await renderPage(ComparePage))],
      ["feed", JSON.stringify(await (await statisticsJson()).json())],
    ];
    for (const [i, c] of CATEGORIES.entries()) {
      surfaces.push([`${c.slug} hub`, visible(await renderPage(CategoryHubPage, { category: c.slug }))]);
      surfaces.push([`${c.slug} page`, visible(await renderPage(StateCategoryPage, { state: STATES[i * 5]!.slug, slug: `${c.slug}-cost` }))]);
    }
    for (const [name, body] of surfaces) {
      expect(body.match(/states with estimates|states? counted|not counted|Not listed here|compared here|\b369\b/)?.[0], name).toBeUndefined();
      expect(body, name).toMatch(/all 50 states and (?:DC|the District of Columbia)/);
    }
  });
});

describe("hubs list every row and link only the pages the index policy keeps", () => {
  const NOTE = /The calculator covers every row, including those without a details link\./;

  it.each(STATES.map((s) => [s.slug, s.code] as const))("/%s", async (slug, code) => {
    const html = await renderPage(StateHubPage, { state: slug });
    expect(bodyRows(html)).toHaveLength(CATEGORIES.length);
    const expected = PAGE_INDEX.filter((p) => p.state.code === code && isIndexable(code, p.category.slug)).map((p) => p.path);
    const links = bodyRows(html).flatMap(spokeLinks);
    expect(links.sort()).toEqual(expected.sort());
    expect(NOTE.test(visible(html))).toBe(expected.length > 0 && expected.length < CATEGORIES.length);
  });

  it.each(CATEGORIES.map((c) => c.slug))("/category/%s", async (category) => {
    const html = await renderPage(CategoryHubPage, { category });
    expect(bodyRows(html)).toHaveLength(51);
    const expected = PAGE_INDEX.filter((p) => p.category.slug === category && isIndexable(p.state.code, category)).map((p) => p.path);
    expect(expected.length).toBeGreaterThan(0);
    expect(bodyRows(html).flatMap(spokeLinks).sort()).toEqual(expected.sort());
    for (const [i, s] of [...STATES].sort((a, b) => a.name.localeCompare(b.name)).entries()) {
      const target = isIndexable(s.code, category) ? `/${s.slug}/${category}-cost` : `/${s.slug}#${category}`;
      expect([...bodyRows(html)[i]!.matchAll(/href="([^"]+)"[^>]*>([^<]*)</g)].map((m) => [m[1], m[2]])).toEqual([[target, s.name]]);
    }
  });

  it("the statistics table names the highest and lowest state, and links it only when that page is linked elsewhere", async () => {
    const html = await renderPage(StatisticsPage);
    expect(spokeLinks(html).filter((href) => !linked.has(href))).toEqual([]);
    for (const c of CATEGORIES) {
      const medians = table(c.slug).map((r) => r.cost_median);
      expect(visible(html), c.slug).toContain(usd(Math.max(...medians)));
      expect(visible(html), c.slug).toContain(usd(Math.min(...medians)));
    }
  });
});

describe("personal injury case expenses are not put in cost order with attorney fees", () => {
  const LEFT_OUT =
    "Personal injury is left out of that order because its figures are case expenses only. The real estate closing figure is attorney fees only, not total closing costs.";
  const billed = CATEGORIES.filter((c) => c.slug !== PI);

  it("the matter-order sentence ranks seven matter types and says why the eighth is missing", () => {
    const v = collect((p) => {
      const text = categoryMixSentence(p.ctx, p.label);
      if (p.category === PI) return text === null ? [] : [`has an order: ${text}`];
      if (!text) return ["no sentence"];
      const out: string[] = [];
      if (!text.endsWith(LEFT_OUT)) out.push("exclusion is not explained");
      if (text.replace(LEFT_OUT, "").includes("Personal Injury")) out.push(`compares with personal injury: ${text}`);
      if (!/\bthe 7\b|of 7\b/.test(text)) out.push(`does not say 7: ${text}`);
      const own = row(p.code, p.category).cost_median;
      const rank = 1 + billed.filter((c) => row(p.code, c.slug).cost_median > own).length;
      const stated = text.match(/(\d+)(?:st|nd|rd|th) of 7/);
      if (stated && Number(stated[1]) !== rank) out.push(`${stated[0]} but ${rank}`);
      return out;
    });
    expect(v).toEqual([]);
  });

  it("the largest-to-smallest ratio leaves personal injury out for every state", () => {
    const ratio = (code: string) => {
      const medians = billed.map((c) => row(code, c.slug).cost_median);
      return Math.max(...medians) / Math.min(...medians);
    };
    const typical = Math.round(middle(STATES.map((s) => ratio(s.code))) * 10) / 10;
    const v = collect((p) => {
      const text = stateShapeSentences(p.ctx, p.label).join(" ");
      const stated = text.match(
        /Among the 7 matter types compared by median estimate, the largest in .+?, (.+?), is ([\d.]+)x the smallest, (.+?), (?:against ([\d.]+)x for|the same as in) the typical state/,
      );
      if (p.category === PI) return /x the smallest/.test(text) ? ["prints a ratio on a personal injury page"] : [];
      if (!stated) return ["no ratio"];
      const own = Math.round(ratio(p.code) * 10) / 10;
      if (stated[4] === undefined ? own !== typical : Number(stated[4]) === own) return [`own ${own}x, typical ${typical}x: ${stated[0]}`];
      const medians = billed.map((c) => row(p.code, c.slug).cost_median);
      const at = (value: number) =>
        joinList(billed.filter((c) => row(p.code, c.slug).cost_median === value).map((c) => `${lowerKeepAcronyms(c.displayName)}${c.slug === "real-estate" ? " (attorney fees)" : ""}`));
      const out: string[] = [];
      if (Number(stated[2]) !== own || Math.abs(Number(stated[4] ?? own) - typical) >= 0.051) out.push(`${stated[0]} but ${own}x and ${typical}x`);
      if (stated[1] !== at(Math.max(...medians)) || stated[3] !== at(Math.min(...medians))) out.push(`names the wrong ends: ${stated[0]}`);
      return out;
    });
    expect(v).toEqual([]);
  });

  it("the matter table says what the personal injury and closing rows cover", async () => {
    for (const [state, slug] of [["alabama", "dui-cost"], ["alabama", "personal-injury-cost"], ["ohio", "divorce-cost"]] as const) {
      const body = visible(await renderPage(StateCategoryPage, { state, slug }));
      const matters = body.slice(body.indexOf("by matter type"));
      expect(matters, `${state} ${slug}`).toMatch(/Personal Injury \(case expenses\) \$/);
      expect(matters, `${state} ${slug}`).toMatch(/Real Estate Closing \(attorney fees\) \$/);
      expect(matters, `${state} ${slug}`).toContain("Personal injury figures are estimated case expenses, not attorney fees");
      expect(matters, `${state} ${slug}`).toContain("Real estate closing figures are estimated attorney fees for a closing, not total closing costs.");
      expect(matters.slice(0, 1500), `${state} ${slug}`).not.toMatch(/\blevel\b/);
    }
  });
});

const sentences = (p: Page) =>
  [
    clusterSentence(p.ctx),
    neighborSentence(p.ctx, p.label),
    sensitivitySentence(p.ctx),
    overlapSentence(p.ctx),
    ...rateGroupSentences(p.ctx, p.label),
    ...movementSentences(p.ctx, p.label),
    ...tierAnalysisSentences(p.ctx, p.label, "simple"),
    ...tierAnalysisSentences(p.ctx, p.label, "complex"),
    ...assumptionItems(p.ctx, p.label),
  ].filter((s): s is string => s !== null);

describe("lists of states", () => {
  it("join the last name with 'and', and say 'among them' only when names are missing", () => {
    let partial = 0;
    const v = collect((p) =>
      sentences(p).flatMap((text) => {
        const out: string[] = [];
        if (new RegExp(`${NAME_RE}, ${NAME_RE}(?= (?:records?|has|have)\\b| also\\b| among them|[).])`).test(text)) out.push(`no 'and': ${text}`);
        for (const m of text.matchAll(/(\d+) (?:other |nearest |tracked |next )*states?[^.]*? among them/g)) {
          partial++;
          if (names(m[0]).length >= Number(m[1])) out.push(`'among them' lists every state: ${text}`);
        }
        return out;
      }),
    );
    expect(partial).toBeGreaterThan(50);
    expect(v).toEqual([]);
  });

  it("the nearest states above and below include every state level with the last one named", () => {
    let longer = 0;
    const v = collect((p) => {
      const own = row(p.code, p.category).cost_median;
      const text = movementSentences(p.ctx, p.label).join(" ");
      const side = (above: boolean) => {
        const rows = table(p.category)
          .filter((r) => (above ? r.cost_median > own : r.cost_median < own))
          .sort((a, b) => Math.abs(a.cost_median - own) - Math.abs(b.cost_median - own));
        const edge = rows[4];
        return (edge ? rows.filter((r) => Math.abs(r.cost_median - own) <= Math.abs(edge.cost_median - own)) : rows)
          .map((r) => r.state_code)
          .sort();
      };
      const said = (re: RegExp) => {
        const m = text.match(re);
        return m ? { count: Number(m[1] ?? 1), list: codes(names(m[2]!)) } : { count: 0, list: [] };
      };
      const up = said(/Passing the (?:(\d+) )?nearest states? above \((.+?)\)/);
      const down = said(/Passing under the (?:(\d+) )?nearest states? below \((.+?)\)/);
      if (side(true).length > 5) longer++;
      return [
        ...(up.list.join() === side(true).join() && up.count === side(true).length ? [] : [`above ${up.list} but ${side(true)}`]),
        ...(down.list.join() === side(false).join() && down.count === side(false).length ? [] : [`below ${down.list} but ${side(false)}`]),
      ];
    });
    expect(longer).toBeGreaterThan(50);
    expect(v).toEqual([]);
  });

  it("'the next state' names every state at that figure", () => {
    let several = 0;
    const v = collect((p) => {
      const own = row(p.code, p.category);
      const rows = table(p.category);
      const out: string[] = [];
      const check = (text: string, value: (r: SeedRow) => number, amount: string, listed: string, count: string | undefined) => {
        const at = rows.filter((r) => r.state_code !== p.code && value(r) === money(amount)).length;
        const said = names(listed).length;
        if (at > 1) several++;
        if (Number(count ?? 1) !== at || (said !== at && !/among them/.test(listed))) out.push(`${at} states at ${amount}: ${text}`);
      };
      const position = neighborSentence(p.ctx, p.label) ?? "";
      for (const m of position.matchAll(/next (?:(\d+) )?states? (?:up|down)(?:,| is) (.+?)(?:, (?:is|are) (?:\$[\d,]+ away )?at| at) (\$[\d,]+)/g)) {
        check(position, (r) => r.cost_median, m[3]!, m[2]!, m[1]);
      }
      for (const m of position.matchAll(/(?:the state immediately above is|the (\d+) states immediately above,) (.+?)(?:, are)? at (\$[\d,]+)/g)) {
        check(position, (r) => r.cost_median, m[3]!, m[2]!, m[1]);
      }
      if (own.hourly_rate_median) {
        const rate = rateGroupSentences(p.ctx, p.label)[0]!;
        for (const m of rate.matchAll(/next (?:(\d+) )?(?:states? up|one down|down|states down)(?:,| is) (.+?)(?:, are)? at (\$[\d,]+)/g)) {
          check(rate, (r) => r.hourly_rate_median ?? 0, m[3]!, m[2]!, m[1]);
        }
      }
      return out;
    });
    expect(several).toBeGreaterThan(5);
    expect(v).toEqual([]);
  });
});

describe("bands, months and hours say what the figures are", () => {
  it("touching bands are not called overlapping, and unequal figures are not joined with 'where'", () => {
    let touching = 0;
    const v = collect((p) => {
      const text = overlapSentence(p.ctx) ?? "";
      const [simple, moderate, complex] = ["simple", "moderate", "complex"].map((t) => row(p.code, p.category, t));
      const out: string[] = [];
      if (/ where the (?:moderate|complex) tier starts/.test(text)) out.push(text);
      if (/moderate and complex bands overlap/.test(text) && moderate!.cost_high === complex!.cost_low) out.push(`only touch: ${text}`);
      if (moderate!.cost_high === complex!.cost_low && simple!.cost_high < moderate!.cost_low) touching++;
      const upTo = text.match(/bands overlap from (\$[\d,]+)(?: to (\$[\d,]+))?/);
      if (upTo && upTo[2] !== usd(moderate!.cost_high)) out.push(`overlap has no upper end: ${text}`);
      if (assumptionItems(p.ctx, p.label).some((item) => /belongs to both bands/.test(item))) out.push("unnamed bands");
      return out;
    });
    expect(touching).toBeGreaterThan(0);
    expect(v).toEqual([]);
  });

  it("the simple-tier block names the month midpoint it divides by", () => {
    let seen = 0;
    const v = collect((p) => {
      const { duration, durationMonths } = p.ctx.tiers.simple!;
      const block = calculationBlocks(p.ctx, p.label).find((b) => b.lead === "Simple tier.");
      if (!block || !/ a month/.test(block.body) || !/\d-\d/.test(duration ?? "")) return [];
      seen++;
      return block.body.includes(`the ${durationMonths}-month midpoint of the assumed ${duration}`) ? [] : [block.body];
    });
    expect(seen).toBeGreaterThan(200);
    expect(v).toEqual([]);
  });

  it("every page that turns a total into hours says the total is treated as attorney time", () => {
    const v = collect((p) =>
      p.category === PI || assumptionItems(p.ctx, p.label).some((item) => /treats? (?:all of|the whole estimate).* as attorney time/.test(item))
        ? []
        : ["no caveat"],
    );
    expect(v).toEqual([]);
  });

  it("real estate pages say the figure is the attorney's fee for the closing", async () => {
    const NOTE = "Real estate closing figures are estimated attorney fees for a closing, not total closing costs.";
    for (const html of [
      await renderPage(StateCategoryPage, { state: "mississippi", slug: "real-estate-cost" }),
      await renderPage(EmbedPage, { state: "mississippi", slug: "real-estate-cost" }),
      await renderPage(CategoryHubPage, { category: "real-estate" }),
      await renderPage(StateHubPage, { state: "mississippi" }),
      await renderPage(StatisticsPage),
    ]) {
      expect(visible(html)).toContain(NOTE);
    }
  });
});

describe("the District of Columbia is counted beside the 50 states, not as one of them", () => {
  const AS_A_STATE = /\b51 (?:tracked |other )?states\b|states tracked here/;
  const CALLED_A_STATE = /\bthe same state\b|\bthe state's (?:rank|position)\b|\bthe state (?:is|lands)\b|statewide|\bin (?:this|your) state\b/i;

  it.each(CATEGORIES.map((c) => c.slug))("%s: no page counts 51 states, and each names its comparison group", async (category) => {
    const wrong: string[] = [];
    for (const state of STATES) {
      const body = visible(await renderPage(StateCategoryPage, { state: state.slug, slug: `${category}-cost` }));
      const found = body.match(AS_A_STATE);
      if (found) wrong.push(`${state.slug}: ${found[0]}`);
      if (!body.includes(`midpoint of state medians across ${ALL}`)) wrong.push(`${state.slug}: comparison group is not named`);
      if (!body.includes(`midpoint of ${ALL}`)) wrong.push(`${state.slug}: the first answer does not name the group`);
    }
    expect(wrong).toEqual([]);
  });

  it("the DC pages do not call DC a state", async () => {
    for (const { slug } of CATEGORIES) {
      const body = visible(await renderPage(StateCategoryPage, { state: "district-of-columbia", slug: `${slug}-cost` }));
      expect(body.match(CALLED_A_STATE)?.[0], slug).toBeUndefined();
    }
    const hub = visible(await renderPage(StateHubPage, { state: "district-of-columbia" }));
    expect(hub.match(CALLED_A_STATE)?.[0]).toBeUndefined();
    expect(hub).not.toMatch(AS_A_STATE);
  });
});

describe("wording", () => {
  it("the settlement estimator's source link is named after the page it opens", () => {
    const { source, sourceLabel } = SETTLEMENT_CONTINGENCY_FIGURE;
    expect(new URL(source!).hostname).toBe("www.alllaw.com");
    expect(sourceLabel).toBe("AllLaw: Lawyers' Fees in Your Personal Injury Case");
    const form = readFileSync(join(process.cwd(), "src/components/calculator/settlement-estimator-form.tsx"), "utf8");
    expect(form).toContain("sourceLabel={SETTLEMENT_CONTINGENCY_FIGURE.sourceLabel}");
    expect(form).not.toMatch(/Nolo/);
  });

  it("the complexity question carries an article", () => {
    const questions = PAGES.map((p) => [pageKey(p), buildStateFaq(p.ctx, p.label).map((f) => f.question).find((q) => /vary by complexity/.test(q))]);
    expect(questions.filter(([, q]) => !/^Does the cost of an? .+ vary by complexity in .+\?$/.test(q ?? ""))).toEqual([]);
  });

  it("'District of Columbia law' takes no article", async () => {
    const page = async (slug: string) => visible(await renderPage(StateCategoryPage, { state: "district-of-columbia", slug }));
    expect(await page("personal-injury-cost")).toContain("is set by District of Columbia law");
    expect(await page("dui-cost")).toContain("depends on District of Columbia law");
    expect(await page("estate-planning-cost")).toContain("depends on District of Columbia probate law");
  });

  it("the category texts carry no sentence that only says where the tiers are printed", () => {
    expect(JSON.stringify(CATEGORIES)).not.toMatch(/rise from the simple tier|shown next to the simple-tier|figures on this page are separate estimates/);
  });

  it("the statistics headline names the matter as a case", async () => {
    expect(visible(await renderPage(StatisticsPage))).toContain("the average of state median costs for a criminal defense case");
  });

  it("the guide does not call a modeled estimate real, or an estimate page a flat-fee range", async () => {
    const body = visible(await renderPage(GuidePage));
    expect(body).not.toMatch(/real hourly-billing|real flat-fee/);
    expect(body).toContain("shows modeled total-cost estimates by complexity and hourly rates, not flat-fee quotes");
  });

  it("the settlement estimator and the personal injury pages give the same contingency range", async () => {
    const settlement = visible(await renderPage(SettlementPage));
    expect(settlement).not.toMatch(/25–40%/);
    expect(settlement).toMatch(/commonly 33–40%/);
    expect(settlement).not.toMatch(/most common (?:before litigation|pre-litigation)/);
    expect(await renderPage(SettlementPage)).toContain('href="https://www.alllaw.com/articles/nolo/personal-injury/lawyers-fees.html"');
    expect(visible(await renderPage(StateCategoryPage, { state: "texas", slug: "personal-injury-cost" }))).toMatch(/commonly 33-40% of any recovery/);
  });

  it("the update on divorce facts does not tie an unverified residency entry to the fee sentence", async () => {
    const body = visible(await renderPage(UpdatesPage));
    expect(body).toContain("Where that entry is the filing fee, the state's divorce cost page says the fee depends on the state, court and case type.");
  });
});

describe("an embedded calculator carries the same caveats as the page", () => {
  const SAMPLE = [["texas", "personal-injury"], ["california", "divorce"], ["ohio", "dui"], ["mississippi", "real-estate"]] as const;
  const InFrame = async (props: Parameters<typeof EmbedPage>[0]) => createElement(SiteChrome, null, await EmbedPage(props));
  afterEach(() => setPathname("/"));

  it.each(SAMPLE)("%s %s: disclaimer above and below, nationwide fees and durations labeled", async (state, category) => {
    setPathname(`/embed/${state}/${category}-cost`);
    const body = visible(await renderPage(InFrame, { state, slug: `${category}-cost` }));
    const where = STATES.find((s) => s.slug === state)!.name;
    expect(body).toContain(`typical nationwide ranges, not specific to ${where}`);
    expect(body).toContain(durationNote(STATES.find((s) => s.slug === state)!.code, category));
    expect(body.indexOf("Read the full disclaimer")).toBeGreaterThan(-1);
    expect(body.indexOf("Read the full disclaimer")).toBeLessThan(body.indexOf("What affects this cost"));
    expect(body.lastIndexOf(DISCLAIMER_TEXT.replace(/\s+/g, " "))).toBeGreaterThan(body.indexOf("What affects this cost"));
  });

  it("a divorce embed links the source of its court filing fee and says what the fee covers", async () => {
    const verified = STATES.filter((s) => getDivorceFacts(s.code).filingFee.status !== "not-verified");
    expect(verified.length).toBeGreaterThan(25);
    for (const s of verified) {
      const html = await renderPage(EmbedPage, { state: s.slug, slug: "divorce-cost" });
      const fee = getDivorceFacts(s.code).filingFee;
      if (fee.status === "not-verified") continue;
      for (const source of fee.sources) expect(html, s.slug).toContain(`href="${source.url.replace(/&/g, "&amp;")}"`);
      expect(visible(html), s.slug).toMatch(/A filing fee entry covers the charges stated in the source linked with it/);
    }
  });
});
