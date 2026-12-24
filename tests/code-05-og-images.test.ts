/**
 * tests/code-05-og-images.test.ts
 *
 * CODE-05 (부속P §4) — share images with the computed answer baked in. Since 2026-12-23 a data page shares the chart it
 * shows (src/app/charts/[file]/route.tsx), so these checks read the image's own figures instead of the route's source:
 *   - a [state]/[slug] page's image is 1200x630 and carries that page's low, median and high for every tier
 *   - every image is dated from a content-dates record, never `new Date()`
 *   - twitter:card=summary_large_image (via buildMeta(), sitewide)
 *   - no fake ratings/superlatives in any image
 *   - /legal-cost-statistics has its own real-data image
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import "./regressions/helpers/render";
import { ogImages, renderChart, usd } from "./regressions/helpers/chart-image";
import costsSeed from "@/data/seed/costs.json";
import * as chartRoute from "@/app/charts/[file]/route";
import { generateMetadata as entityMetadata } from "@/app/[state]/[slug]/page";
import { generateMetadata as statisticsMetadata } from "@/app/legal-cost-statistics/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { allCharts, categoryChart, chartPath, divorceTermsChart, matterTypeChart, stateChart, tierChart } from "@/lib/seo/charts";
import { getOgAsOfLabel } from "@/lib/seo/og-freshness";
import { phoneFile } from "@/lib/seo/phone-chart";
import { buildStatisticsAggregate } from "@/lib/seo/statistics";
import { costFamilyKey, dateLabel, getFamilyDate } from "@/lib/content-dates";

interface SeedRow {
  category: string;
  state_code: string;
  complexity: string;
  cost_low: number;
  cost_median: number;
  cost_high: number;
}
const SEED = costsSeed as unknown as SeedRow[];

const ROUTE = "src/app/charts/[file]/route.tsx";
const FOOTER = "src/lib/seo/chart-footer.ts";
const IMAGE_CODE = [ROUTE, FOOTER, "src/lib/seo/phone-chart.ts", "src/lib/seo/charts.ts", "src/lib/seo/og-freshness.ts", "src/app/opengraph-image.tsx"];

function readSource(relPath: string): string {
  return readFileSync(path.resolve(__dirname, "..", relPath), "utf8");
}

/**
 * Strips /* block *\/ and // line comments before scanning for forbidden
 * fabricated-content keywords, so a guardrail comment explaining what the
 * code deliberately does NOT do (e.g. "no fake ratings/superlatives") isn't
 * itself mistaken for the fabricated content it's warning against.
 */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
}

const SUPERLATIVE = /rating|stars|#1\b|best in|cheapest|guaranteed/i;

const PAIRS = STATES.flatMap((state) => CATEGORIES.map((category) => ({ state, category })));

describe("CODE-05: getOgAsOfLabel — real, non-fabricated freshness label", () => {
  it("produces a human-readable label from the page family's content-dates record", () => {
    const label = getOgAsOfLabel([costFamilyKey("divorce")]);
    expect(label).toMatch(/^Updated /);
    // Must reflect the record's year, not `new Date()`'s year.
    const year = new Date(getFamilyDate(costFamilyKey("divorce"))!.date).getUTCFullYear();
    expect(label).toContain(String(year));
  });

  it("is empty when no record exists", () => {
    expect(getOgAsOfLabel([])).toBe("");
    expect(getOgAsOfLabel(["cost:not-a-category"])).toBe("");
  });
});

describe("CODE-05: a [state]/[slug] page's share image bakes in the real computed range + freshness", () => {
  it("is a 1200x630 PNG, and every page declares that size", async () => {
    expect(await renderChart("california-divorce-cost-by-complexity.png")).toEqual({
      status: 200,
      format: "PNG",
      width: 1200,
      height: 630,
    });
    for (const { state, category } of PAIRS) {
      const meta = await entityMetadata({ params: Promise.resolve({ state: state.slug, slug: `${category.slug}-cost` }) });
      const images = ogImages(meta);
      expect(images, `${state.slug}/${category.slug}`).toHaveLength(1);
      expect(images[0], `${state.slug}/${category.slug}`).toMatchObject({
        url: `/charts/${state.slug}-${category.slug}-cost-by-complexity.png`,
        width: 1200,
        height: 630,
      });
    }
  });

  it("is a next/og ImageResponse built ahead of time, never on the edge runtime", () => {
    const src = readSource(ROUTE);
    expect(src).toMatch(/from ["']next\/og["']/);
    expect(src).toMatch(/ImageResponse/);
    expect(chartRoute.dynamic).toBe("force-static");
    expect(chartRoute.dynamicParams).toBe(false);
    expect(chartRoute).not.toHaveProperty("runtime");
  });

  it("carries the page's low, median and high for every tier exactly as the seed file has them", async () => {
    for (const { state, category } of PAIRS) {
      const label = `${state.slug}/${category.slug}`;
      const chart = tierChart(state, category)!;
      if (chart.body.kind !== "rows") throw new Error(label);
      const meta = await entityMetadata({ params: Promise.resolve({ state: state.slug, slug: `${category.slug}-cost` }) });
      const alt = ogImages(meta)[0]!.alt;
      const seeds = ["simple", "moderate", "complex"].map(
        (tier) =>
          SEED.find((r) => r.state_code === state.code && r.category === category.slug && r.complexity === tier)!,
      );
      expect(chart.body.rows.map((r) => [r.from, r.marker, r.to]), label).toEqual(
        seeds.map((r) => [r.cost_low, r.cost_median, r.cost_high]),
      );
      for (const seed of seeds) {
        expect(alt, label).toContain(`${usd(seed.cost_low)} to ${usd(seed.cost_high)} (median ${usd(seed.cost_median)})`);
      }
    }
  });

  it("renders a real dated marker from the page family's record, never `new Date()`", () => {
    expect(readSource(FOOTER)).toMatch(/getOgAsOfLabel\(chart\.dateKeys\)/);
    expect(readSource(ROUTE)).toContain("{siteLine(chart)}");
    expect(readSource(ROUTE)).toContain("phoneChart(chart, phoneFooter(chart))");
    for (const { state, category } of PAIRS) {
      const chart = tierChart(state, category)!;
      expect(getOgAsOfLabel(chart.dateKeys)).toBe(dateLabel(getFamilyDate(costFamilyKey(category.slug))!));
    }
  });

  it("never bakes in a fabricated rating/superlative", () => {
    for (const file of [ROUTE, FOOTER, "src/lib/seo/phone-chart.ts", "src/lib/seo/charts.ts"]) {
      expect(stripComments(readSource(file)), file).not.toMatch(SUPERLATIVE);
    }
  });

  it("uses brand teal accent, consistent with the rest of the site's OG images", () => {
    expect(readSource(ROUTE)).toMatch(/#0D9488/);
  });
});

describe("CODE-05: the state, matter and divorce charts draw the seed file's medians", () => {
  const median = (state: string, category: string, tier: string) =>
    SEED.find((r) => r.state_code === state && r.category === category && r.complexity === tier)!.cost_median;
  const middle = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    const half = sorted.length / 2;
    return sorted.length % 2 ? sorted[Math.floor(half)]! : (sorted[half - 1]! + sorted[half]!) / 2;
  };
  const midpoint = (category: string) => middle(STATES.map((s) => median(s.code, category, "moderate")));

  const COVERS: Record<string, string> = { "personal-injury": " (case expenses)", "real-estate": " (attorney fees)" };

  it.each(STATES.map((s) => [s.slug, s] as const))("%s: one bar per matter, from zero to its median, with the midpoint marked", (_slug, state) => {
    const chart = stateChart(state)!;
    if (chart.body.kind !== "rows") throw new Error("expected rows");
    const expected = CATEGORIES.map((category) => ({
      label: `${category.displayName}${COVERS[category.slug] ?? ""}`,
      from: 0,
      to: median(state.code, category.slug, "moderate"),
      marker: midpoint(category.slug),
      value: usd(median(state.code, category.slug, "moderate")),
    })).sort((a, b) => a.label.localeCompare(b.label));
    expect([...chart.body.rows].sort((a, b) => a.label.localeCompare(b.label))).toEqual(expected);
    const drawn = chart.body.rows.map((r) => r.to);
    expect(drawn).toEqual([...drawn].sort((a, b) => b - a));
  });

  it.each(CATEGORIES.map((c) => [c.slug, c] as const))("%s: one column per state at its median, high to low, with the midpoint line", (slug, category) => {
    const { body } = categoryChart(category)!;
    if (body.kind !== "columns") throw new Error("expected columns");
    expect(Object.fromEntries(body.columns.map((c) => [c.label, [c.from, c.to]]))).toEqual(
      Object.fromEntries(STATES.map((s) => [s.code, [0, median(s.code, slug, "moderate")]])),
    );
    expect(body.columns).toHaveLength(STATES.length);
    const drawn = body.columns.map((c) => c.to);
    expect(drawn).toEqual([...drawn].sort((a, b) => b - a));
    expect(body.reference).toBe(midpoint(slug));
  });

  it("the divorce chart runs each state from its simple to its complex median", () => {
    const { body } = divorceTermsChart();
    if (body.kind !== "columns") throw new Error("expected columns");
    expect(body.columns).toHaveLength(STATES.length);
    expect(Object.fromEntries(body.columns.map((c) => [c.label, [c.from, c.to]]))).toEqual(
      Object.fromEntries(STATES.map((s) => [s.code, [median(s.code, "divorce", "simple"), median(s.code, "divorce", "complex")]])),
    );
  });
});

describe("CODE-05: freshness marker present + no `new Date()` on every share image", () => {
  it("every chart is dated from a content-dates record", () => {
    expect(allCharts().size).toBe(PAIRS.length + STATES.length + CATEGORIES.length + 2);
    for (const chart of allCharts().values()) {
      expect(getOgAsOfLabel(chart.dateKeys), chart.file).toMatch(/^(?:Updated|Sources checked) [A-Z][a-z]+ \d{4}$/);
    }
  });

  it("no share-image code fabricates a freshness date via `new Date()`", () => {
    for (const file of IMAGE_CODE) expect(stripComments(readSource(file)), file).not.toMatch(/new Date\(\)/);
  });

  it("every chart is prerendered under its own file name, and an unknown name is a 404", async () => {
    expect(chartRoute.generateStaticParams().map((p) => p.file).sort()).toEqual([...allCharts().keys()].flatMap((file) => [file, phoneFile(file)]).sort());
    for (const file of allCharts().keys()) expect(file).toMatch(/^[a-z]+(?:-[a-z]+)*\.png$/);
    expect((await renderChart("atlantis-divorce-cost-by-complexity.png")).status).toBe(404);
  });
});

describe("CODE-05: /legal-cost-statistics share image is data-driven, real, dated", () => {
  it("is the page's own 1200x630 chart", async () => {
    const [image] = ogImages(await statisticsMetadata());
    expect(image).toMatchObject({ url: chartPath(matterTypeChart()), width: 1200, height: 630 });
    expect(await renderChart(matterTypeChart().file)).toEqual({ status: 200, format: "PNG", width: 1200, height: 630 });
  });

  it("plots the lowest, average and highest state median of buildStatisticsAggregate, and states the top and bottom average", async () => {
    const { categoryRows } = buildStatisticsAggregate();
    const { body, alt } = matterTypeChart();
    if (body.kind !== "rows") throw new Error("expected rows");
    expect(body.rows.map((r) => [r.from, r.marker, r.to])).toEqual(
      categoryRows.map((r) => [r.lowestState.median, r.nationalAverage, r.highestState.median]),
    );
    expect(alt).toContain(usd(categoryRows[0]!.nationalAverage));
    expect(alt).toContain(usd(categoryRows.at(-1)!.nationalAverage));
  });

  it("never bakes in a fabricated rating/superlative", () => {
    for (const chart of allCharts().values()) {
      const labels = chart.body.kind === "rows" ? chart.body.rows.map((r) => r.label) : [chart.body.first, chart.body.last];
      expect([chart.title, chart.subtitle, chart.alt, chart.measure, ...labels].join(" "), chart.file).not.toMatch(
        SUPERLATIVE,
      );
    }
  });
});

describe("CODE-05: sitewide twitter:card=summary_large_image (buildMeta)", () => {
  it("buildMeta() emits twitter.card = summary_large_image for every caller", () => {
    const src = readSource("src/lib/seo.ts");
    expect(src).toMatch(/card:\s*["']summary_large_image["']/);
  });

  it("[state]/[slug]/page.tsx and legal-cost-statistics/page.tsx route their metadata through buildMeta", () => {
    const entityPage = readSource("src/app/[state]/[slug]/page.tsx");
    expect(entityPage).toMatch(/buildMeta\(/);
    const statsPage = readSource("src/app/legal-cost-statistics/page.tsx");
    expect(statsPage).toMatch(/buildMeta\(/);
  });
});
