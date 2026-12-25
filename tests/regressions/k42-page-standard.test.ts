import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Metadata } from "next";
import { renderPage } from "./helpers/render";
import { ogImages } from "./helpers/chart-image";
import { metadata as layoutMetadata } from "@/app/layout";
import HomePage from "@/app/page";
import AboutPage, { metadata as aboutMetadata } from "@/app/about/page";
import CompareLayout, { metadata as compareMetadata } from "@/app/compare/layout";
import ComparePage from "@/app/compare/page";
import DivorceHubPage, { generateMetadata as divorceMetadata } from "@/app/divorce-cost-by-state/page";
import EmbedPage, { metadata as embedMetadata } from "@/app/embed/page";
import GuidePage, { metadata as guideMetadata } from "@/app/how-legal-fees-work/page";
import StatisticsPage, { generateMetadata as statisticsMetadata } from "@/app/legal-cost-statistics/page";
import SettlementPage, { metadata as settlementMetadata } from "@/app/settlement-estimator/page";
import UpdatesPage, { metadata as updatesMetadata } from "@/app/updates/page";
import EntityPage, { generateMetadata as entityMetadata } from "@/app/[state]/[slug]/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { PUBLISHER } from "@/lib/constants/publisher";
import { STATES } from "@/lib/constants/states";
import { formatDate, getFamilyDate } from "@/lib/content-dates";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { NEWEST_UPDATE_DATE } from "@/lib/site-updates";

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const jsonLd = (html: string): Array<Record<string, unknown>> =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const node = JSON.parse(m[1]!.replace(/\\u003c/g, "<"));
    return Array.isArray(node["@graph"]) ? node["@graph"] : [node];
  });

const sourceLinks = (html: string) =>
  [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)]
    .map((m) => m[1]!)
    .filter((url) => !url.startsWith(CANONICAL_ORIGIN) && !url.startsWith(PUBLISHER.url));

interface Page {
  path: string;
  render: () => Promise<string>;
  meta: () => Promise<Metadata>;
  date: string;
}

const compareHtml = async () => renderToStaticMarkup(createElement(CompareLayout, null, createElement(ComparePage)));

const SINGLE: Page[] = [
  { path: "/", render: () => renderPage(HomePage), meta: async () => layoutMetadata, date: getFamilyDate("page:home")!.date },
  {
    path: "/legal-cost-statistics",
    render: () => renderPage(StatisticsPage),
    meta: () => statisticsMetadata(),
    date: getFamilyDate("page:legal-cost-statistics")!.date,
  },
  {
    path: "/divorce-cost-by-state",
    render: () => renderPage(DivorceHubPage),
    meta: () => divorceMetadata(),
    date: getFamilyDate("page:divorce-cost-by-state")!.date,
  },
  { path: "/compare", render: compareHtml, meta: async () => compareMetadata, date: getFamilyDate("page:compare")!.date },
  { path: "/about", render: () => renderPage(AboutPage), meta: async () => aboutMetadata, date: getFamilyDate("page:about")!.date },
  {
    path: "/settlement-estimator",
    render: () => renderPage(SettlementPage),
    meta: async () => settlementMetadata,
    date: getFamilyDate("page:settlement-estimator")!.date,
  },
  { path: "/embed", render: () => renderPage(EmbedPage), meta: async () => embedMetadata, date: getFamilyDate("page:embed")!.date },
  { path: "/updates", render: () => renderPage(UpdatesPage), meta: async () => updatesMetadata, date: NEWEST_UPDATE_DATE },
  { path: "/how-legal-fees-work", render: () => renderPage(GuidePage), meta: async () => guideMetadata, date: getFamilyDate("guide")!.date },
];

const entity = (state: string, category: string): Page => ({
  path: `/${state}/${category}-cost`,
  render: () => renderPage(EntityPage, { state, slug: `${category}-cost` } as never),
  meta: () => entityMetadata({ params: Promise.resolve({ state, slug: `${category}-cost` }) }),
  date: getFamilyDate(`cost:${category}`)!.date,
});

// One state per matter type, spread over the alphabet.
const ENTITIES = CATEGORIES.map((category, i) => entity(STATES[i * 6]!.slug, category.slug));

const CHARTED: Array<[path: string, page: Page, file: string, sharedCard?: boolean]> = [
  // Next.js gives the root opengraph-image file precedence over metadata, so the home page keeps the site card.
  ["/", SINGLE[0]!, "average-legal-cost-by-matter-type.png", true],
  ["/legal-cost-statistics", SINGLE[1]!, "average-legal-cost-by-matter-type.png"],
  ["/divorce-cost-by-state", SINGLE[2]!, "uncontested-vs-contested-divorce-cost-by-state.png"],
  ["/compare", SINGLE[3]!, "average-legal-cost-by-matter-type.png"],
  ...ENTITIES.map((page): [string, Page, string] => [
    page.path,
    page,
    `${page.path.slice(1).replace("/", "-")}-by-complexity.png`,
  ]),
];

describe("K42 S3: one data chart per page, the same file in the page, the share image and the structured data", () => {
  it.each(CHARTED)("%s", async (path, page, file, sharedCard = false) => {
    const html = await page.render();
    const figures = html.match(/<figure\b[\s\S]*?<\/figure>/g) ?? [];
    expect(figures).toHaveLength(1);
    const img = figures[0]!.match(/<img\b[^>]*>/)![0];
    expect(img).toContain(`src="/charts/${file}"`);
    expect(img).toContain('width="1200"');
    expect(img).toContain('height="630"');
    expect(img).toContain('loading="lazy"');
    const alt = img.match(/alt="([^"]*)"/)![1]!;
    expect(alt.match(/\$[\d,]+/g)!.length).toBeGreaterThanOrEqual(2);
    expect(alt.trim()).toMatch(/\.$/);
    expect(text(figures[0]!.match(/<figcaption[\s\S]*?<\/figcaption>/)![0])).toMatch(
      path === "/" ? /Source: .+\.$/ : /Source: .+ Updated [A-Z][a-z]+ \d{1,2}, \d{4}\.$/,
    );

    const images = jsonLd(html).flatMap((node) => (node.image ? [node.image] : []));
    expect(images).toContain(`${CANONICAL_ORIGIN}/charts/${file}`);

    const updated = [...text(html).matchAll(/Updated ([A-Z][a-z]+ \d{1,2}, \d{4})/g)].map((m) => m[1]);
    expect(new Set(updated), "one update date on the page, the chart included").toEqual(new Set([formatDate(page.date, "day")]));

    const og = ogImages(await page.meta());
    if (sharedCard) expect(og.map((image) => image.url)).toEqual(["/opengraph-image"]);
    else expect(og).toEqual([{ url: `/charts/${file}`, width: 1200, height: 630, alt: alt.replace(/&#x27;/g, "'") }]);
    expect(path).toBe(page.path);
  });
});

describe("K42 S4 and S5: share image and description length", () => {
  it.each(SINGLE.filter((p) => p.path !== "/").map((p) => [p.path, p] as const))("%s", async (_path, page) => {
    const meta = await page.meta();
    expect(ogImages(meta)).toHaveLength(1);
    expect(ogImages(meta)[0]).toMatchObject({ width: 1200, height: 630 });
    const length = String(meta.description).length;
    expect(length, String(meta.description)).toBeGreaterThanOrEqual(70);
    expect(length, String(meta.description)).toBeLessThanOrEqual(160);
  });

  it("every state and matter page", async () => {
    for (const state of STATES) {
      for (const category of CATEGORIES) {
        const meta = await entity(state.slug, category.slug).meta();
        const length = String(meta.description).length;
        expect(length, `${state.slug}/${category.slug}: ${meta.description}`).toBeGreaterThanOrEqual(70);
        expect(length, `${state.slug}/${category.slug}: ${meta.description}`).toBeLessThanOrEqual(160);
      }
    }
  });
});

describe("K42 S6: a page that prints figures links to an outside source", () => {
  it.each(CHARTED.map(([path, page]) => [path, page] as const))("%s", async (_path, page) => {
    expect(sourceLinks(await page.render()).length).toBeGreaterThan(0);
  });

  it("/compare and /legal-cost-statistics list every source their figures cite", async () => {
    const { default: costs } = await import("@/data/seed/costs.json");
    const cited = [...new Set((costs as Array<{ sources: string[] }>).flatMap((r) => r.sources))];
    expect(cited.length).toBeGreaterThan(10);
    for (const path of ["/compare", "/legal-cost-statistics"]) {
      const links = sourceLinks((await SINGLE.find((p) => p.path === path)!.render()).replaceAll("&amp;", "&"));
      for (const url of cited) expect(links, `${path} ${url}`).toContain(url);
    }
  });
});

describe("K42 S7: the date on screen, the structured data and the publisher agree", () => {
  it.each([...SINGLE, ...ENTITIES].map((p) => [p.path, p] as const))("%s", async (_path, page) => {
    const html = await page.render();
    expect(text(html)).toMatch(new RegExp(`(?:Updated|updated) ${formatDate(page.date, "day")}`));
    const dated = jsonLd(html).filter((node) => node.dateModified);
    expect(dated.length).toBeGreaterThan(0);
    for (const node of dated) {
      expect(node.dateModified).toBe(page.date);
      const publisher = node.publisher as Record<string, unknown>;
      expect([publisher["@type"], publisher.name, publisher.url]).toEqual(["Organization", PUBLISHER.name, PUBLISHER.url]);
    }
  });
});
