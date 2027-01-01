/**
 * tests/k09-discover-hygiene.test.ts — K09 acceptance (부속M §9 K09).
 *
 * Two requirements:
 *  1. robots meta `max-image-preview:large` on all indexable pages (source
 *     audit over every explicit `robots:` declaration in src/app/ and the
 *     buildMeta() helper that most pages route through).
 *  2. Hub/insight pages (/[state], /category/[category],
 *     /divorce-cost-by-state) have a >=1200px-wide, 16:9-ish OG image
 *     (the site image since the modeled charts went).
 */

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import "./regressions/helpers/render";
import { ogImages } from "./regressions/helpers/chart-image";
import { generateMetadata as stateMetadata } from "@/app/[state]/page";
import { generateMetadata as entityMetadata } from "@/app/[state]/[slug]/page";
import { generateMetadata as categoryMetadata } from "@/app/category/[category]/page";
import { generateMetadata as divorceHubMetadata } from "@/app/divorce-cost-by-state/page";
import { metadata as incomeMetadata } from "@/app/chapter-7-income-limits/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";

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

describe("K09 — hub share images", () => {
  it("state and matter hubs draw no chart of modeled figures: they share the 1200x630 site image", async () => {
    const metas = [
      ...(await Promise.all(STATES.map((s) => stateMetadata({ params: Promise.resolve({ state: s.slug }) })))),
      ...(await Promise.all(CATEGORIES.map((c) => categoryMetadata({ params: Promise.resolve({ category: c.slug }) })))),
    ];
    for (const meta of metas) {
      const [image] = ogImages(meta);
      expect(image, String(meta.title)).toMatchObject({ url: "/opengraph-image", width: 1200, height: 630 });
    }
  });
});

describe("K09 — /divorce-cost-by-state share image", () => {
  it("draws no chart of modeled figures: it shares the site image", async () => {
    const [image] = ogImages(await divorceHubMetadata());
    expect(image).toMatchObject({ url: "/opengraph-image", width: 1200, height: 630 });
  });
});

describe("K09 — /chapter-7-income-limits share image", () => {
  it("shares the site image", () => {
    const [image] = ogImages(incomeMetadata);
    expect(image).toMatchObject({ url: "/opengraph-image", width: 1200, height: 630 });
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
    expect(image!.url).toBe("/opengraph-image");
  });
});
