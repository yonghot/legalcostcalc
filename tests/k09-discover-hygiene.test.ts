/**
 * tests/k09-discover-hygiene.test.ts — K09 acceptance (부속M §9 K09).
 *
 * Two requirements:
 *  1. robots meta `max-image-preview:large` on all indexable pages (source
 *     audit over every explicit `robots:` declaration in src/app/ and the
 *     buildMeta() helper that most pages route through).
 *  2. Hub/insight pages (/[state], /category/[category],
 *     /divorce-cost-by-state) have a >=1200px-wide, 16:9-ish OG image
 *     generated from real dataset figures (next/og ImageResponse), not a
 *     generic/static placeholder. Since 2026-12-23 that image is the chart
 *     the page shows, so the checks compare its figures with the seed file.
 */

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import "./regressions/helpers/render";
import { ogImages, renderChart, usd } from "./regressions/helpers/chart-image";
import costsSeed from "@/data/seed/costs.json";
import { generateMetadata as stateMetadata } from "@/app/[state]/page";
import { generateMetadata as entityMetadata } from "@/app/[state]/[slug]/page";
import { generateMetadata as categoryMetadata } from "@/app/category/[category]/page";
import { generateMetadata as divorceHubMetadata } from "@/app/divorce-cost-by-state/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { INDEXABLE_PAGES } from "@/lib/page-index";

const SEED = costsSeed as unknown as Array<{
  category: string;
  state_code: string;
  complexity: string;
  cost_median: number;
}>;

function readSource(relPath: string): string {
  return readFileSync(path.resolve(__dirname, "..", relPath), "utf8");
}

describe("K09 — max-image-preview:large on robots declarations", () => {
  it("src/app/layout.tsx sets the site-wide default with max-image-preview:large", () => {
    const src = readSource("src/app/layout.tsx");
    const robotsMatch = src.match(/robots:\s*\{[^}]*\}/);
    expect(robotsMatch).not.toBeNull();
    expect(robotsMatch![0]).toMatch(/index:\s*true/);
    expect(robotsMatch![0]).toMatch(/"max-image-preview":\s*"large"/);
  });

  it("src/lib/seo.ts's buildMeta() merges max-image-preview:large into every explicit robots override it emits", () => {
    // Next.js does NOT deep-merge metadata.robots across route segments — a
    // child route's explicit robots object REPLACES the parent layout's
    // robots block entirely. buildMeta() is the single call site most pages
    // route their robots override through (e.g. the T09 thin-page noindex
    // gate on /[state]/[slug]) — verify it always injects the directive
    // rather than trusting inheritance, which would silently drop it.
    const src = readSource("src/lib/seo.ts");
    expect(src).toMatch(/"max-image-preview":\s*"large"/);
    // The merge must apply whenever a caller passes a robots override.
    expect(src).toMatch(/resolvedRobots/);
  });

  it("src/app/[state]/[slug]/page.tsx's noindex override still resolves through buildMeta (inherits max-image-preview:large)", () => {
    const src = readSource("src/app/[state]/[slug]/page.tsx");
    expect(src).toMatch(/robots:\s*indexable\s*\?\s*undefined\s*:\s*\{[^}]*index:\s*false[^}]*\}/);
    // Must be routed through buildMeta, not a hand-rolled Metadata object.
    expect(src).toMatch(/buildMeta\(/);
  });

  it("src/app/embed/[state]/[slug]/page.tsx's noindex,nofollow override explicitly carries max-image-preview:large", () => {
    const src = readSource("src/app/embed/[state]/[slug]/page.tsx");
    const robotsMatch = src.match(/robots:\s*\{[^}]*index:\s*false[^}]*\}/);
    expect(robotsMatch).not.toBeNull();
    expect(robotsMatch![0]).toMatch(/"max-image-preview":\s*"large"/);
  });

  it("every page that declares its own metadata object without buildMeta() has no robots override (so it inherits the layout default)", () => {
    // The home route hand-rolls a Metadata object instead of calling
    // buildMeta() — confirm it does not re-declare `robots` (which would
    // shadow the root layout's max-image-preview:large without carrying it
    // forward).
    const files = ["src/app/page.tsx"];
    for (const f of files) {
      const src = readSource(f);
      const metadataBlockMatch = src.match(/export const metadata:\s*Metadata\s*=\s*\{[\s\S]*?\n\};/);
      expect(metadataBlockMatch).not.toBeNull();
      expect(metadataBlockMatch![0]).not.toMatch(/robots:/);
    }
  });

  it("privacy, terms and embed moved onto buildMeta() (og:url) and still declare no robots override", () => {
    for (const f of ["src/app/embed/page.tsx", "src/app/privacy/page.tsx", "src/app/terms/page.tsx"]) {
      const src = readSource(f);
      const block = src.match(/export const metadata:\s*Metadata\s*=\s*buildMeta\(\{[\s\S]*?\n\}\);/);
      expect(block, f).not.toBeNull();
      expect(block![0]).not.toMatch(/robots:/);
    }
  });
});

const HUB_IMAGE = { status: 200, format: "PNG", width: 1200, height: 630 };

const mediansOf = (category: string, tier = "moderate") =>
  INDEXABLE_PAGES.filter((p) => p.category.slug === category).map(
    (p) =>
      SEED.find((r) => r.state_code === p.state.code && r.category === category && r.complexity === tier)!.cost_median,
  );

describe("K09 — /[state] hub share image is data-driven, >=1200px wide, 16:9-ish", () => {
  it("every state hub shares its own 1200x630 chart, with that state's lowest and highest median from the seed file", async () => {
    for (const state of STATES) {
      const [image] = ogImages(await stateMetadata({ params: Promise.resolve({ state: state.slug }) }));
      expect(image, state.slug).toMatchObject({
        url: `/charts/${state.slug}-legal-costs-by-matter-type.png`,
        width: 1200,
        height: 630,
      });
      const medians = SEED.filter(
        (r) =>
          r.state_code === state.code &&
          r.complexity === "moderate" &&
          INDEXABLE_PAGES.some((p) => p.state.code === state.code && p.category.slug === r.category),
      ).map((r) => r.cost_median);
      expect(image!.alt, state.slug).toContain(usd(Math.min(...medians)));
      expect(image!.alt, state.slug).toContain(usd(Math.max(...medians)));
    }
  });

  it("the image file is a real 1200x630 PNG", async () => {
    expect(await renderChart("texas-legal-costs-by-matter-type.png")).toEqual(HUB_IMAGE);
  });
});

describe("K09 — /category/[category] hub share image is data-driven, >=1200px wide, 16:9-ish", () => {
  it("every matter hub shares its own 1200x630 chart, with the lowest and highest state median from the seed file", async () => {
    for (const category of CATEGORIES) {
      const [image] = ogImages(await categoryMetadata({ params: Promise.resolve({ category: category.slug }) }));
      expect(image, category.slug).toMatchObject({
        url: `/charts/${category.slug}-cost-by-state.png`,
        width: 1200,
        height: 630,
      });
      const medians = mediansOf(category.slug);
      expect(image!.alt, category.slug).toContain(usd(Math.min(...medians)));
      expect(image!.alt, category.slug).toContain(usd(Math.max(...medians)));
    }
  });

  it("the image file is a real 1200x630 PNG", async () => {
    expect(await renderChart("bankruptcy-cost-by-state.png")).toEqual(HUB_IMAGE);
  });
});

describe("K09 — /divorce-cost-by-state hub share image is data-driven, >=1200px wide, 16:9-ish", () => {
  it("shares its own 1200x630 chart, with the uncontested and contested ranges from the seed file", async () => {
    const [image] = ogImages(await divorceHubMetadata());
    expect(image).toMatchObject({
      url: "/charts/uncontested-vs-contested-divorce-cost-by-state.png",
      width: 1200,
      height: 630,
    });
    for (const tier of ["simple", "complex"]) {
      const medians = mediansOf("divorce", tier);
      expect(image!.alt, tier).toContain(`${usd(Math.min(...medians))} to ${usd(Math.max(...medians))}`);
    }
  });

  it("the image file is a real 1200x630 PNG", async () => {
    expect(await renderChart("uncontested-vs-contested-divorce-cost-by-state.png")).toEqual(HUB_IMAGE);
  });
});

describe("K09 — no forbidden design tokens in the chart code (design/forbidden.md)", () => {
  const src = readSource("src/app/charts/[file]/route.tsx");

  it("draws with next/og in brand teal (#0D9488)", () => {
    expect(src).toMatch(/from ["']next\/og["']/);
    expect(src).toMatch(/ImageResponse/);
    expect(src).toMatch(/#0D9488/);
  });

  it("uses no gradient", () => {
    expect(src).not.toMatch(/from-purple-|to-blue-|gradient/);
  });

  it("uses no pure black (#000000)", () => {
    expect(src.toLowerCase()).not.toMatch(/#000000|#000\b/);
  });
});

describe("K09 — existing OG images (pre-K09) remain 1200x630", () => {
  it("src/app/opengraph-image.tsx size is 1200x630", () => {
    const src = readSource("src/app/opengraph-image.tsx");
    expect(src).toMatch(/width:\s*1200/);
    expect(src).toMatch(/height:\s*630/);
  });

  it("a [state]/[slug] page's share image is 1200x630", async () => {
    const [image] = ogImages(
      await entityMetadata({ params: Promise.resolve({ state: "new-york", slug: "dui-cost" }) }),
    );
    expect(image).toMatchObject({ width: 1200, height: 630 });
    expect(await renderChart(image!.url.replace("/charts/", ""))).toEqual(HUB_IMAGE);
  });
});
