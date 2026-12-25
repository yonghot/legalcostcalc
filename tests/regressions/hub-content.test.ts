import { afterEach, describe, expect, it, vi } from "vitest";
import type { Metadata } from "next";
import costsSeed from "@/data/seed/costs.json";
import { renderPage } from "./helpers/render";
import StateHubPage, { generateMetadata as stateMetadata } from "@/app/[state]/page";
import CategoryHubPage, { generateMetadata as categoryMetadata } from "@/app/category/[category]/page";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import ComparePage from "@/app/compare/page";
import HomePage from "@/app/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";
import { GET as statisticsJson } from "@/app/legal-cost-statistics/data.json/route";
import { casePhrase } from "@/lib/constants/case-words";
import { CATEGORIES } from "@/lib/constants/categories";
import { PUBLISHER } from "@/lib/constants/publisher";
import { STATES } from "@/lib/constants/states";
import { isIndexable } from "@/lib/index-policy";
import { NOT_PLEA_OR_TRIAL } from "@/lib/next-steps";
import { hasPublishedDivorceFact } from "@/lib/services/divorce-court-facts-service";
import { proseState } from "@/lib/utils/format";
import { PAGE_INDEX } from "@/lib/page-index";
import { categoryChart, matterTypeChart, divorceTermsChart, stateChart } from "@/lib/seo/charts";
import { CANONICAL_ORIGIN } from "@/lib/seo";

interface SeedRow {
  category: string;
  state_code: string;
  complexity: string;
  cost_low: number;
  cost_median: number;
  cost_high: number;
  hourly_rate_low: number | null;
  hourly_rate_median: number | null;
  hourly_rate_high: number | null;
  typical_duration: string | null;
  sources: string[];
}

const SEED = costsSeed as unknown as SeedRow[];
const PI = "personal-injury";
const TAGS: Record<string, string> = { [PI]: " (case expenses)", "real-estate": " (attorney fees)" };

const seed = (state: string, category: string, tier: string) =>
  SEED.find((r) => r.state_code === state && r.category === category && r.complexity === tier)!;

const listedStates = (category: string) =>
  SEED.filter((r) => r.category === category && r.complexity === "moderate").map((r) => r.state_code);
const MATTERS = [...CATEGORIES].sort((a, b) => a.sortOrder - b.sortOrder);

const mediansOf = (category: string) => listedStates(category).map((s) => seed(s, category, "moderate").cost_median);

function middle(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(half)]! : (sorted[half - 1]! + sorted[half]!) / 2;
}

/** Signed percent from the midpoint, halves away from zero: the one rounding every table and sentence uses. */
const percentFrom = (value: number, base: number) => {
  const size = Math.round((Math.abs(value - base) / base) * 100);
  return value < base && size > 0 ? -size : size;
};

const usd = (n: number) => `$${Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ",")}`;

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/** A schedule's second line (no row header of its own) joins the row above it as its last cell. */
const tables = (html: string) =>
  [...html.matchAll(/<tbody[\s\S]*?<\/tbody>/g)].map((body) => {
    const rows: string[][] = [];
    for (const [tr] of body[0].matchAll(/<tr\b[\s\S]*?<\/tr>/g)) {
      const cells = [...tr.matchAll(/<t[dh]\b[\s\S]*?<\/t[dh]>/g)].map((cell) =>
        text(cell[0].replace(/<span class="[^"]*md:hidden[^"]*">[\s\S]*?<\/span>/g, "")),
      );
      if (tr.includes('scope="row"')) rows.push(cells);
      else rows.at(-1)!.push(...cells);
    }
    return rows;
  });

const jsonLd = (html: string): Array<Record<string, unknown>> =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
    JSON.parse(m[1]!.replace(/\\u003c/g, "<")),
  );

const answerTo = (html: string, question: RegExp) => {
  const heading = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>\s*(?:<div\b[^>]*>\s*)?<p\b[^>]*>([\s\S]*?)<\/p>/g)].find((m) =>
    question.test(text(m[1]!)),
  );
  expect(heading, String(question)).toBeDefined();
  return text(heading![2]!);
};

const ogImages = (meta: Metadata) =>
  (meta.openGraph as { images?: Array<{ url: string; width: number; height: number; alt: string }> }).images ?? [];

type Hub = [name: string, render: () => Promise<string>, meta: () => Promise<Metadata>];

const HUBS: Hub[] = [
  ...STATES.map((s): Hub => [
    `/${s.slug}`,
    () => renderPage(StateHubPage, { state: s.slug }),
    () => stateMetadata({ params: Promise.resolve({ state: s.slug }) }),
  ]),
  ...CATEGORIES.map((c): Hub => [
    `/category/${c.slug}`,
    () => renderPage(CategoryHubPage, { category: c.slug }),
    () => categoryMetadata({ params: Promise.resolve({ category: c.slug }) }),
  ]),
];

describe("S6/S7/S8: every hub is dated, attributed, sourced and answers its own questions", () => {
  it.each(HUBS)("%s", async (path, render, metadata) => {
    const html = await render();
    const body = text(html);
    const meta = await metadata();

    const article = jsonLd(html).find((n) => n["@type"] === "Article")!;
    expect(article, "Article JSON-LD").toBeDefined();
    expect(article.url).toBe(`${CANONICAL_ORIGIN}${path}`);
    expect((article.author as { name: string }).name).toBe(PUBLISHER.name);
    const shown = body.match(/Updated ([A-Z][a-z]+ \d{1,2}, 20\d\d)/)?.[1];
    expect(shown, "visible day-level date").toBeDefined();
    expect(new Date(`${shown} UTC`).toISOString().slice(0, 10)).toBe(article.dateModified);
    expect(body).toContain(`Published by ${PUBLISHER.name}`);

    const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0), `heading ${i}`).toBeLessThanOrEqual(1));

    const questions = [...html.matchAll(/<h[23]\b[^>]*>([^<]*\?)<\/h[23]>(\s*(?:<div\b[^>]*>\s*)?<p\b[^>]*>([\s\S]*?)<\/p>)?/g)];
    expect(questions.length).toBeGreaterThanOrEqual(3);
    for (const [, question, , answer] of questions) {
      const words = text(answer ?? "").split(" ").length;
      expect(words, question).toBeGreaterThanOrEqual(15);
      expect(words, question).toBeLessThanOrEqual(90);
    }

    const sources = html.slice(html.search(/<h2\b[^>]*>Sources<\/h2>/));
    const links = [...sources.matchAll(/<a\b[^>]*href="(https:\/\/[^"]+)"/g)].map((m) => m[1]!);
    expect(links).toContain("https://www.bls.gov/ooh/legal/lawyers.htm");

    const description = String(meta.description);
    expect(description.length).toBeGreaterThanOrEqual(70);
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it.each(STATES.map((s) => [s.slug, s.code] as const))("%s cites every source its rows carry", async (slug, code) => {
    const html = await renderPage(StateHubPage, { state: slug });
    const expected = new Set(CATEGORIES.flatMap((c) => seed(code, c.slug, "moderate").sources));
    for (const url of expected) expect(html).toContain(`href="${url}"`);
  });
});

describe("S3/S4: each hub shows one data chart and shares it", () => {
  it.each(HUBS)("%s", async (_path, render, metadata) => {
    const html = await render();
    const figures = [...html.matchAll(/<figure\b[\s\S]*?<\/figure>/g)].map((m) => m[0]);
    expect(figures).toHaveLength(1);
    const img = figures[0]!.match(/<img\b[^>]*>/)![0];
    const attr = (name: string) => img.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
    expect(attr("src")).toMatch(/^\/charts\/[a-z-]+\.png$/);
    expect(attr("width")).toBe("1200");
    expect(attr("height")).toBe("630");
    expect(attr("loading")).toBe("lazy");
    expect(attr("alt")!.match(/\$\d[\d,]*/g)!.length).toBeGreaterThanOrEqual(2);
    expect(text(figures[0]!.match(/<figcaption\b[\s\S]*?<\/figcaption>/)![0])).toMatch(
      /published national fee guides and rate surveys.*Updated [A-Z][a-z]+ \d{1,2}, 20\d\d/,
    );
    const [og] = ogImages(await metadata());
    expect(og).toMatchObject({ url: attr("src"), width: 1200, height: 630 });
    expect(jsonLd(html).find((n) => n["@type"] === "Article")!.image).toBe(`${CANONICAL_ORIGIN}${attr("src")}`);
  });
});

describe("counts of states name DC separately, and a hub lists every row and says why some rows have no link", () => {
  const dcListed = (category: string) => listedStates(category).includes("DC");

  it.each(CATEGORIES.map((c) => c.slug))("/category/%s never counts DC as a state", async (category) => {
    const html = await renderPage(CategoryHubPage, { category });
    const meta = await categoryMetadata({ params: Promise.resolve({ category }) });
    const chart = categoryChart(CATEGORIES.find((c) => c.slug === category)!)!;
    const n = listedStates(category).length;
    const states = dcListed(category) ? n - 1 : n;
    const surfaces = [text(html), String(meta.description), chart.subtitle, chart.alt];
    for (const surface of surfaces) {
      const counts = [...surface.matchAll(/(\d+) states( and (?:DC|the District of Columbia))?/g)];
      expect(counts.length, surface.slice(0, 80)).toBeGreaterThan(0);
      for (const [whole, count, dc] of counts) {
        expect(Number(count), whole).toBe(states);
        expect(Boolean(dc), whole).toBe(dcListed(category));
      }
      expect(surface).not.toContain("DC included");
    }
  });

  const signature = (r: SeedRow) =>
    [r.cost_low, r.cost_median, r.cost_high, r.hourly_rate_low, r.hourly_rate_median, r.hourly_rate_high, r.typical_duration].join("|");
  const twins = (state: string, category: string) => {
    const own = signature(seed(state, category, "moderate"));
    return SEED.filter(
      (r) => r.category === category && r.complexity === "moderate" && r.state_code !== state && signature(r) === own,
    ).length;
  };

  it.each(STATES.map((s) => [s.slug, s.code] as const))("/%s", async (slug, code) => {
    const html = await renderPage(StateHubPage, { state: slug });
    const body = text(html);
    const rowLinks = [...html.match(/<tbody[\s\S]*?<\/tbody>/)![0].matchAll(/<tr\b[\s\S]*?<\/tr>/g)].filter((tr) => tr[0].includes('scope="row"')).map(
      (tr) => tr[0].match(/<a\b[^>]*href="([^"]+)"/)?.[1] ?? null,
    );
    expect(rowLinks).toEqual(MATTERS.map((c) => (isIndexable(code, c.slug) ? `/${slug}/${c.slug}-cost` : null)));
    for (const c of MATTERS) if (isIndexable(code, c.slug)) expect(twins(code, c.slug), c.slug).toBe(0);
    const note = "The calculator covers every row, including those without a details link.";
    expect(body.includes(note)).toBe(rowLinks.includes(null) && rowLinks.some((href) => href !== null));
    expect(body).not.toContain("same modeled moderate-complexity figures as another state");
    expect(body).not.toMatch(/Not listed here|compared here/);
    const compared = answerTo(html, /higher than in other states\?$/);
    expect(compared).toMatch(new RegExp(`\\b(?:all|the) ${CATEGORIES.length} matter types\\b`));
  });

  it("positive control: the shipped policy has states with linked rows and states without", () => {
    const some = STATES.filter((s) => PAGE_INDEX.some((p) => p.state.code === s.code && isIndexable(s.code, p.category.slug)));
    expect(some.length).toBeGreaterThan(0);
    expect(some.length).toBeLessThan(STATES.length);
  });
});

describe("every page that prints a count of states says the count includes DC", () => {
  const NOTE = "Counts of states include the District of Columbia.";

  it("DC is one of the counted states for every matter type", () => {
    for (const c of CATEGORIES) expect(listedStates(c.slug), c.slug).toContain("DC");
  });

  it.each(CATEGORIES.map((c, i) => [`/${STATES[i * 6]!.slug}/${c.slug}-cost`, STATES[i * 6]!.slug, `${c.slug}-cost`] as const))("%s", async (_path, state, slug) => {
    expect(text(await renderPage(StateCategoryPage, { state, slug }))).toContain(NOTE);
  });

  it("the statistics page, its JSON feed, the comparison page and a state hub", async () => {
    expect(text(await renderPage(StatisticsPage))).toContain(NOTE);
    expect(((await (await statisticsJson()).json()) as { averageDefinition: string }).averageDefinition).toContain(NOTE);
    expect(text(await renderPage(ComparePage))).toContain(NOTE);
    expect(text(await renderPage(StateHubPage, { state: "texas" }))).toContain(NOTE);
  });

  it("the home page does not call the 51 jurisdictions states", async () => {
    const body = text(await renderPage(HomePage));
    expect(body).toContain("View all 50 states and DC");
    expect(body).not.toMatch(/51 states/);
  });
});

describe("the source list covers every row, not only the last state of a matter type", () => {
  afterEach(() => {
    vi.doUnmock("@/lib/page-index");
    vi.resetModules();
  });

  it("lists a source that a single state cites", async () => {
    const actual = await vi.importActual<typeof import("@/lib/page-index")>("@/lib/page-index");
    vi.resetModules();
    vi.doMock("@/lib/page-index", () => ({
      ...actual,
      getCostSources: (state: string, category: string) => [
        "https://shared.example/guide",
        ...(state === "AL" && category === "divorce" ? ["https://alabama.example/fees"] : []),
        ...(category === "dui" ? ["https://dui.example/rates"] : []),
      ],
    }));
    const { allHubFigures, categoryHubFigures, hubSources } = await import("@/lib/seo/hub-figures");
    const urls = (groups: ReturnType<typeof hubSources>) => groups.map((g) => [g.label, g.links.map((l) => l.url)]);
    expect(urls(hubSources(categoryHubFigures("divorce")))).toEqual([
      ["Every state", ["https://shared.example/guide"]],
      ["Some states", ["https://alabama.example/fees"]],
    ]);
    expect(urls(hubSources(allHubFigures()))).toEqual([
      ["Every matter type", ["https://shared.example/guide"]],
      ["Divorce", ["https://alabama.example/fees"]],
      ["DUI / DWI", ["https://dui.example/rates"]],
    ]);
  });
});

describe("the midpoint is defined where it is used, and personal injury figures are called case expenses", () => {
  it.each(HUBS)("%s defines the midpoint", async (_path, render) => {
    const body = text(await render());
    expect(body).toMatch(/midpoint(?: is| \()?(?: is)? ?the median of the state medians/);
  });

  it("the personal injury hub never presents the figures as the cost of the attorney or the case", async () => {
    const html = await renderPage(CategoryHubPage, { category: PI });
    const answer = answerTo(html, /^Which states have the highest and lowest/);
    expect(answer).toMatch(/^By median case-expense estimate at moderate complexity, the highest are /);
    const meta = await categoryMetadata({ params: Promise.resolve({ category: PI }) });
    expect(String(meta.description)).toMatch(/^Compare personal injury case expenses across .+: median estimates from \$/);
    for (const c of CATEGORIES.filter((x) => x.slug !== PI)) {
      const other = await renderPage(CategoryHubPage, { category: c.slug });
      const measure = c.slug === "real-estate" ? "attorney-fee estimate" : "estimate";
      expect(answerTo(other, /^Which states have the highest and lowest/), c.slug).toMatch(
        new RegExp(`^By median ${measure} at moderate complexity, `),
      );
    }
  });

  it("the attorney rate column names the tier it belongs to", async () => {
    for (const html of [await renderPage(StateHubPage, { state: "texas" }), await renderPage(CategoryHubPage, { category: "divorce" })]) {
      expect(html).toContain(">Attorney rate (moderate)<");
      expect(html).not.toContain(">Attorney rate<");
    }
  });
});

describe("a chart is dated by every record its figures come from", () => {
  it("cost charts carry the cost families they draw", () => {
    const all = CATEGORIES.map((c) => `cost:${c.slug}`);
    expect(matterTypeChart().dateKeys).toEqual(expect.arrayContaining(all));
    expect(divorceTermsChart().dateKeys).toContain("cost:divorce");
    for (const c of CATEGORIES) expect(categoryChart(c)!.dateKeys).toContain(`cost:${c.slug}`);
    for (const s of STATES) expect(stateChart(s)!.dateKeys).toEqual(expect.arrayContaining(all));
  });
});

describe("K37: state hub tables repeat the seed figures", () => {
  it.each(STATES.map((s) => [s.slug, s.code, s.name] as const))("%s", async (slug, code, name) => {
    const html = await renderPage(StateHubPage, { state: slug });
    const [costs, comparison] = tables(html);
    expect(costs).toHaveLength(MATTERS.length);
    expect(comparison).toHaveLength(MATTERS.length);
    MATTERS.forEach(({ slug: category, displayName }, i) => {
      const [simple, moderate, complex] = ["simple", "moderate", "complex"].map((t) => seed(code, category, t));
      expect(costs![i]).toEqual([
        `${displayName} Cost${TAGS[category] ?? ""}`,
        usd(moderate!.cost_median),
        usd(simple!.cost_median),
        usd(complex!.cost_median),
        category === PI ? "Contingency" : `${usd(moderate!.hourly_rate_median!)}/hr`,
        `Moderate range ${usd(moderate!.cost_low)} to ${usd(moderate!.cost_high)} ${casePhrase(category, "moderate")}` +
          (category === "dui" ? ` ${NOT_PLEA_OR_TRIAL.label}` : "") +
          (category === "divorce" && hasPublishedDivorceFact(code) ? ` Court filing fee and residency rule in ${proseState(name)}` : ""),
      ]);

      const midpoint = middle(mediansOf(category));
      const percent = percentFrom(moderate!.cost_median, midpoint);
      const rank = 1 + mediansOf(category).filter((m) => m > moderate!.cost_median).length;
      expect(comparison![i]).toEqual([
        `${displayName}${TAGS[category] ?? ""}`,
        usd(moderate!.cost_median),
        usd(midpoint),
        percent === 0 ? "within 1%" : `${percent > 0 ? "+" : "−"}${Math.abs(percent)}%`,
        `${rank} of ${mediansOf(category).length}`,
      ]);
    });
    expect(text(html)).toContain("Personal injury figures are estimated case expenses, not attorney fees");
    expect(text(html)).toContain("Real estate closing figures are estimated attorney fees for a closing, not total closing costs.");
    expect([costs, comparison].flat(2).join(" ")).not.toContain("*");
    expect(text(html)).not.toMatch(/\* ?(?:Personal|Real estate)/);
  });
});

describe("K37: category hub tables repeat the seed figures", () => {
  it.each(CATEGORIES.map((c) => c.slug))("%s", async (category) => {
    const [rows] = tables(await renderPage(CategoryHubPage, { category }));
    const states = [...STATES].sort((a, b) => a.name.localeCompare(b.name));
    expect(rows).toEqual(
      states.map((state) => {
        const [simple, moderate, complex] = ["simple", "moderate", "complex"].map((t) => seed(state.code, category, t));
        return [
          state.name,
          usd(moderate!.cost_median),
          usd(simple!.cost_median),
          usd(complex!.cost_median),
          ...(category === PI ? [] : [`${usd(moderate!.hourly_rate_median!)}/hr`]),
          `Moderate range ${usd(moderate!.cost_low)} to ${usd(moderate!.cost_high)}`,
        ];
      }),
    );
  });
});

describe("K4-a: the sentences on a state hub are true of the seed", () => {
  const span = (values: number[]) => {
    const [min, max] = [Math.min(...values), Math.max(...values)];
    return min === max ? usd(min) : `${usd(min)} to ${usd(max)}`;
  };

  it.each(STATES.map((s) => [s.slug, s.code] as const))("%s", async (slug, code) => {
    const html = await renderPage(StateHubPage, { state: slug });
    const categories = CATEGORIES.map((c) => c.slug);
    const billed = categories.filter((c) => c !== PI);
    const medians = (tier: string, list = billed) => list.map((c) => seed(code, c, tier).cost_median);

    const cost = answerTo(html, /^How much does a lawyer cost in/);
    expect(cost).toContain(
      `${span(medians("simple"))} for a simple case, ${span(medians("moderate"))} for a moderate one and ${span(medians("complex"))} for a complex one`,
    );
    expect(cost).toContain(`${billed.length} matter types`);
    expect(cost).toMatch(/Personal injury is left out/);
    const [lowest, highest] = [Math.min(...medians("moderate", categories)), Math.max(...medians("moderate", categories))];
    expect([lowest, highest], "the lead names the lowest and highest matter, so neither may be a case-expense figure").not.toContain(
      seed(code, PI, "moderate").cost_median,
    );

    const rate = answerTo(html, /^How much do lawyers charge per hour in/);
    const rates = (tier: string) => span(billed.map((c) => seed(code, c, tier).hourly_rate_median!));
    expect(rate).toContain(`${rates("moderate")} an hour`);
    expect(rate).toContain(`${rates("simple")} for simple cases and ${rates("complex")} for complex ones`);

    const compared = answerTo(html, /^Are legal costs in .* higher than in other states\?$/);
    const gaps = categories.map((c) => {
      const midpoint = middle(mediansOf(c));
      return percentFrom(seed(code, c, "moderate").cost_median, midpoint);
    });
    const above = gaps.filter((g) => g > 0).length;
    const below = gaps.filter((g) => g < 0).length;
    if (above === gaps.length) expect(compared).toMatch(/^Yes, for (all|the one)/);
    else if (below === gaps.length) expect(compared).toMatch(/^No\. For (all|the one)/);
    else {
      expect(compared).toMatch(/^It depends on the matter\./);
      const stated = (word: string) => Number(compared.match(new RegExp(`${word} (?:the midpoint of the state medians|it) for (\\d+)`))?.[1] ?? 0);
      expect(stated("above")).toBe(above);
      expect(stated("below")).toBe(below);
      expect(stated("within 1% of")).toBe(gaps.length - above - below);
    }
    const widest = Math.max(...gaps.map(Math.abs));
    if (widest > 0) expect(compared).toContain(`The widest gap is ${widest}% ${gaps.includes(widest) ? "above" : "below"}`);
  });
});

describe("K4-a: the sentences on a category hub are true of the seed", () => {
  it.each(CATEGORIES.map((c) => c.slug))("%s", async (category) => {
    const html = await renderPage(CategoryHubPage, { category });
    const byCode = new Map(STATES.map((s) => [s.code, s.name === "District of Columbia" ? `the ${s.name}` : s.name]));
    const ranked = listedStates(category)
      .map((code) => ({ name: byCode.get(code)!, median: seed(code, category, "moderate").cost_median }))
      .sort((a, b) => b.median - a.median);

    const extremes = answerTo(html, /^Which states have the highest and lowest/);
    const [high, low] = extremes.split("The lowest are ");
    const named = (part: string) =>
      [...part.matchAll(/(the District of Columbia|[A-Z][A-Za-z]+(?: [A-Z][a-z]+)?) \((\$[\d,]+)(?:, tied with (\d+) more)?\)/g)].map(
        (m) => ({ name: m[1]!, amount: m[2]!, tied: Number(m[3] ?? 0) }),
      );
    const check = (list: ReturnType<typeof named>, order: typeof ranked) => {
      expect(list).toHaveLength(5);
      const cutoff = order[4]!.median;
      expect(list.map((x) => x.amount)).toEqual(order.slice(0, 5).map((x) => usd(x.median)));
      for (const x of list) expect(usd(ranked.find((r) => r.name === x.name)!.median)).toBe(x.amount);
      const shownAtCutoff = list.filter((x) => x.amount === usd(cutoff)).length;
      expect(list[4]!.tied).toBe(order.filter((r) => r.median === cutoff).length - shownAtCutoff);
    };
    check(named(high!), ranked);
    check(named(low!), [...ranked].reverse());

    const cost = answerTo(html, /cost in each state\?$/);
    const lowest = ranked[ranked.length - 1]!.median;
    expect(cost).toContain(`runs from ${usd(lowest)} in`);
    expect(cost).toContain(`to ${usd(ranked[0]!.median)} in`);
    for (const r of ranked) {
      const claimed = cost.split("A simple case")[0]!.includes(r.name);
      if (claimed) expect([lowest, ranked[0]!.median], r.name).toContain(r.median);
    }
    expect(cost.includes("case-expense estimate")).toBe(category === PI);
  });
});
