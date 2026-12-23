import { describe, expect, it } from "vitest";
import type { Metadata } from "next";
import costsSeed from "@/data/seed/costs.json";
import { renderPage } from "./helpers/render";
import StateHubPage, { generateMetadata as stateMetadata } from "@/app/[state]/page";
import CategoryHubPage, { generateMetadata as categoryMetadata } from "@/app/category/[category]/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { PUBLISHER } from "@/lib/constants/publisher";
import { STATES } from "@/lib/constants/states";
import { INDEXABLE_PAGES } from "@/lib/page-index";
import { CANONICAL_ORIGIN } from "@/lib/seo";

interface SeedRow {
  category: string;
  state_code: string;
  complexity: string;
  cost_low: number;
  cost_median: number;
  cost_high: number;
  hourly_rate_median: number | null;
  sources: string[];
}

const SEED = costsSeed as unknown as SeedRow[];
const PI = "personal-injury";

const seed = (state: string, category: string, tier: string) =>
  SEED.find((r) => r.state_code === state && r.category === category && r.complexity === tier)!;

const listedStates = (category: string) =>
  INDEXABLE_PAGES.filter((p) => p.category.slug === category).map((p) => p.state.code);

const mediansOf = (category: string) => listedStates(category).map((s) => seed(s, category, "moderate").cost_median);

function middle(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(half)]! : (sorted[half - 1]! + sorted[half]!) / 2;
}

const usd = (n: number) => `$${Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ",")}`;

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const tables = (html: string) =>
  [...html.matchAll(/<tbody[\s\S]*?<\/tbody>/g)].map((body) =>
    [...body[0].matchAll(/<tr\b[\s\S]*?<\/tr>/g)].map((tr) =>
      [...tr[0].matchAll(/<t[dh]\b[\s\S]*?<\/t[dh]>/g)].map((cell) =>
        text(cell[0].replace(/<span class="[^"]*md:hidden[^"]*">[\s\S]*?<\/span>/g, "")),
      ),
    ),
  );

const jsonLd = (html: string): Array<Record<string, unknown>> =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
    JSON.parse(m[1]!.replace(/\\u003c/g, "<")),
  );

const answerTo = (html: string, question: RegExp) => {
  const heading = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>\s*<p\b[^>]*>([\s\S]*?)<\/p>/g)].find((m) =>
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

    const questions = [...html.matchAll(/<h[23]\b[^>]*>([^<]*\?)<\/h[23]>(\s*<p\b[^>]*>([\s\S]*?)<\/p>)?/g)];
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
    const expected = new Set(
      INDEXABLE_PAGES.filter((p) => p.state.code === code).flatMap((p) => seed(code, p.category.slug, "moderate").sources),
    );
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

describe("K37: state hub tables repeat the seed figures", () => {
  it.each(STATES.map((s) => [s.slug, s.code] as const))("%s", async (slug, code) => {
    const html = await renderPage(StateHubPage, { state: slug });
    const [costs, comparison] = tables(html);
    const pages = INDEXABLE_PAGES.filter((p) => p.state.code === code).sort(
      (a, b) => a.category.sortOrder - b.category.sortOrder,
    );
    expect(costs).toHaveLength(pages.length);
    expect(comparison).toHaveLength(pages.length);
    pages.forEach((page, i) => {
      const { slug: category, displayName } = page.category;
      const [simple, moderate, complex] = ["simple", "moderate", "complex"].map((t) => seed(code, category, t));
      const name = category === PI ? `${displayName} Cost *` : `${displayName} Cost`;
      expect(costs![i]!.slice(0, 5)).toEqual([
        name,
        usd(simple!.cost_median),
        `${usd(moderate!.cost_median)} ${usd(moderate!.cost_low)} – ${usd(moderate!.cost_high)}`,
        usd(complex!.cost_median),
        category === PI ? "Contingency" : `${usd(moderate!.hourly_rate_median!)}/hr`,
      ]);

      const midpoint = middle(mediansOf(category));
      const percent = Math.round(((moderate!.cost_median - midpoint) / midpoint) * 100);
      const rank = 1 + mediansOf(category).filter((m) => m > moderate!.cost_median).length;
      expect(comparison![i]).toEqual([
        category === PI ? `${displayName} *` : displayName,
        usd(moderate!.cost_median),
        usd(midpoint),
        percent === 0 ? "within 1%" : `${percent > 0 ? "+" : "−"}${Math.abs(percent)}%`,
        `${rank} of ${mediansOf(category).length}`,
      ]);
    });
    expect(/\* Personal injury figures are estimated case expenses/.test(text(html))).toBe(
      pages.some((p) => p.category.slug === PI),
    );
  });
});

describe("K37: category hub tables repeat the seed figures", () => {
  it.each(CATEGORIES.map((c) => c.slug))("%s", async (category) => {
    const [rows] = tables(await renderPage(CategoryHubPage, { category }));
    const pages = INDEXABLE_PAGES.filter((p) => p.category.slug === category).sort((a, b) =>
      a.state.name.localeCompare(b.state.name),
    );
    expect(rows!.map((r) => r.slice(0, 5))).toEqual(
      pages.map(({ state }) => {
        const [simple, moderate, complex] = ["simple", "moderate", "complex"].map((t) => seed(state.code, category, t));
        return [
          state.name,
          usd(simple!.cost_median),
          `${usd(moderate!.cost_median)} ${usd(moderate!.cost_low)} – ${usd(moderate!.cost_high)}`,
          usd(complex!.cost_median),
          category === PI ? "Contingency" : `${usd(moderate!.hourly_rate_median!)}/hr`,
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
    const categories = INDEXABLE_PAGES.filter((p) => p.state.code === code).map((p) => p.category.slug);
    const billed = categories.filter((c) => c !== PI);
    const medians = (tier: string, list = billed) => list.map((c) => seed(code, c, tier).cost_median);

    const cost = answerTo(html, /^How much does a lawyer cost in/);
    expect(cost).toContain(
      `${span(medians("simple"))} for a simple case, ${span(medians("moderate"))} for a moderate one and ${span(medians("complex"))} for a complex one`,
    );
    expect(cost).toContain(`${billed.length} matter types`);
    expect(/Personal injury is left out/.test(cost)).toBe(categories.includes(PI));

    const rate = answerTo(html, /^How much do lawyers charge per hour in/);
    const rates = (tier: string) => span(billed.map((c) => seed(code, c, tier).hourly_rate_median!));
    expect(rate).toContain(`${rates("moderate")} an hour`);
    expect(rate).toContain(`${rates("simple")} for simple cases and ${rates("complex")} for complex ones`);

    const compared = answerTo(html, /^Are legal costs in .* higher than in other states\?$/);
    const gaps = categories.map((c) => {
      const midpoint = middle(mediansOf(c));
      return Math.round(((seed(code, c, "moderate").cost_median - midpoint) / midpoint) * 100);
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
