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
import IncomeLimitsPage, { metadata as incomeMetadata } from "@/app/chapter-7-income-limits/page";
import SmallEstatePage, { metadata as smallEstateMetadata } from "@/app/small-estate-affidavit/page";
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
import { factsByState } from "@/lib/services/official-facts-service";
import { STAT_FIGURES } from "@/lib/seo/statistics";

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
  {
    path: "/chapter-7-income-limits",
    render: () => renderPage(IncomeLimitsPage),
    meta: async () => incomeMetadata,
    date: getFamilyDate("page:chapter-7-income-limits")!.date,
  },
  {
    path: "/small-estate-affidavit",
    render: () => renderPage(SmallEstatePage),
    meta: async () => smallEstateMetadata,
    date: getFamilyDate("page:small-estate-affidavit")!.date,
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

const DATA_PAGES: Array<[path: string, page: Page]> = SINGLE.slice(0, 5).map((page) => [page.path, page]);

// The charts drew modeled figures: no page shows, shares or describes one.
describe("K42 S3: no page names a retired chart, and each shares the site's card", () => {
  it.each([...SINGLE, ...ENTITIES].map((p) => [p.path, p] as const))("%s", async (_path, page) => {
    const html = await page.render();
    expect(html).not.toMatch(/\/charts\//);
    expect(ogImages(await page.meta())).toEqual([expect.objectContaining({ url: "/opengraph-image", width: 1200, height: 630 })]);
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
  it.each([...DATA_PAGES, ...ENTITIES.map((page) => [page.path, page] as const)])("%s", async (_path, page) => {
    expect(sourceLinks(await page.render()).length).toBeGreaterThan(0);
  });

  it("/legal-cost-statistics and /divorce-cost-by-state link every source of the figures they print", async () => {
    for (const [path, keys] of [
      ["/legal-cost-statistics", STAT_FIGURES.map((f) => f.key)],
      ["/divorce-cost-by-state", ["divorce/filing-fee", "divorce/residency", "divorce/waiting-period"] as const],
    ] as const) {
      const links = sourceLinks((await SINGLE.find((p) => p.path === path)!.render()).replaceAll("&amp;", "&"));
      const cited = keys.flatMap((key) => [...factsByState(key).values()].flat().flatMap((f) => f.sources.map((x) => x.url)));
      expect(cited.length, path).toBeGreaterThan(50);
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
