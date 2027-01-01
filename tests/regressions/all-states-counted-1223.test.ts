import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { renderPage, setPathname } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import StateHubPage from "@/app/[state]/page";
import CategoryHubPage from "@/app/category/[category]/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";
import EmbedPage from "@/app/embed/[state]/[slug]/page";
import { SiteChrome } from "@/components/layout/site-chrome";
import { CATEGORIES } from "@/lib/constants/categories";
import { DISCLAIMER_TEXT } from "@/lib/constants/disclaimer";
import { STATES } from "@/lib/constants/states";
import { INDEXED_PAGES, isIndexable } from "@/lib/index-policy";
import { PAGE_INDEX } from "@/lib/page-index";

const visible = (html: string) =>
  html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:)])/g, "$1");
const linked = new Set(INDEXED_PAGES.map((p) => p.path));
const spokeLinks = (html: string) => [...html.matchAll(/href="(\/[a-z-]+\/[a-z-]+-cost)"/g)].map((m) => m[1]!);
const bodyRows = (html: string, holding: string) =>
  [...(html.match(/<tbody[\s\S]*?<\/tbody>/g)?.find((t) => t.includes(holding)) ?? "").matchAll(/<tr\b[\s\S]*?<\/tr>/g)]
    .map((m) => m[0])
    .filter((tr) => tr.includes('scope="row"'));

describe("hubs list every row and link only the pages the index policy keeps", () => {
  it.each(STATES.map((s) => [s.slug, s.code] as const))("/%s", async (slug, code) => {
    const html = await renderPage(StateHubPage, { state: slug });
    const rows = bodyRows(html, 'id="divorce"');
    expect(rows).toHaveLength(CATEGORIES.length);
    const expected = PAGE_INDEX.filter((p) => p.state.code === code && isIndexable(code, p.category.slug)).map((p) => p.path);
    expect(rows.flatMap(spokeLinks).sort()).toEqual(expected.sort());
  });

  it.each(CATEGORIES.map((c) => c.slug).filter((slug) => slug !== "immigration"))("/category/%s", async (category) => {
    const html = await renderPage(CategoryHubPage, { category });
    const slugs = new Set(STATES.map((s) => s.slug));
    const rows = [...html.matchAll(/<(tr|li) id="([a-z-]+)"[\s\S]*?<\/\1>/g)].filter((m) => slugs.has(m[2]!)).map((m) => m[0]);
    expect(rows).toHaveLength(51);
    const expected = PAGE_INDEX.filter((p) => p.category.slug === category && isIndexable(p.state.code, category)).map((p) => p.path);
    expect(expected.length).toBeGreaterThan(0);
    expect(rows.flatMap(spokeLinks).sort()).toEqual(expected.sort());
  });

  it("the statistics table links a state's page only when that page is linked elsewhere", async () => {
    const html = await renderPage(StatisticsPage);
    expect(spokeLinks(html).filter((href) => !linked.has(href))).toEqual([]);
  });
});

describe("the District of Columbia is counted beside the 50 states, not as one of them", () => {
  const AS_A_STATE = /\b51 (?:tracked |other )?states\b|states tracked here/;
  const CALLED_A_STATE = /\bthe same state\b|\bthe state's (?:rank|position)\b|\bthe state (?:is|lands)\b|statewide|\bin (?:this|your) state\b/i;

  it.each(CATEGORIES.map((c) => c.slug))("%s: no page counts 51 states", async (category) => {
    const wrong: string[] = [];
    for (const state of STATES) {
      const found = visible(await renderPage(StateCategoryPage, { state: state.slug, slug: `${category}-cost` })).match(AS_A_STATE);
      if (found) wrong.push(`${state.slug}: ${found[0]}`);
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

describe("an embedded calculator carries the same caveats as the page", () => {
  const SAMPLE = [["texas", "personal-injury"], ["california", "divorce"], ["ohio", "dui"], ["mississippi", "real-estate"]] as const;
  const InFrame = async (props: Parameters<typeof EmbedPage>[0]) => createElement(SiteChrome, null, await EmbedPage(props));
  afterEach(() => setPathname("/"));

  it.each(SAMPLE)("%s %s: disclaimer above and below", async (state, category) => {
    setPathname(`/embed/${state}/${category}-cost`);
    const body = visible(await renderPage(InFrame, { state, slug: `${category}-cost` }));
    const words = DISCLAIMER_TEXT.replace(/\s+/g, " ");
    expect(body.indexOf("Read the full disclaimer")).toBeGreaterThan(-1);
    expect(body.lastIndexOf(words)).toBeGreaterThan(body.indexOf("Read the full disclaimer"));
  });
});
