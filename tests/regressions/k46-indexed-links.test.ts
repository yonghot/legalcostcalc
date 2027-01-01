import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import NotFound from "@/app/not-found";
import HomePage from "@/app/page";
import StateHubPage from "@/app/[state]/page";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import AboutPage from "@/app/about/page";
import CategoryHubPage from "@/app/category/[category]/page";
import ComparePage from "@/app/compare/page";
import ContactPage from "@/app/contact/page";
import DivorceByStatePage from "@/app/divorce-cost-by-state/page";
import IncomeLimitsPage from "@/app/chapter-7-income-limits/page";
import SmallEstatePage from "@/app/small-estate-affidavit/page";
import EmbedIndexPage from "@/app/embed/page";
import GuidePage from "@/app/how-legal-fees-work/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";
import PrivacyPage from "@/app/privacy/page";
import SearchPage from "@/app/search/page";
import SettlementPage from "@/app/settlement-estimator/page";
import TermsPage from "@/app/terms/page";
import UpdatesPage from "@/app/updates/page";
import { SearchResults } from "@/components/shared/site-search";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { INDEXED_PAGES } from "@/lib/index-policy";

const kept = new Set(INDEXED_PAGES.map((p) => p.path));
const costLinks = (html: string) => [...new Set([...html.matchAll(/<a\b[^>]*\bhref="(\/[a-z-]+\/[a-z-]+-cost)["#?]/g)].map((m) => m[1]!))];
const strays = (html: string) => costLinks(html).filter((href) => !kept.has(href));

const search = async (q = "") => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const html = renderToStaticMarkup(createElement(SearchResults, { asked: q, pages: INDEXED_PAGES.map((p) => [p.state.code, p.category.slug] as const) }));
  const list = html.match(/<ul aria-label="Search results"[\s\S]*?<\/ul>/)?.[0] ?? "";
  return { html, results: [...list.matchAll(/href="([^"]+)"[^>]*>([^<]+)</g)].map((m) => [m[1], m[2]] as const) };
};

describe("no page links to a cost page the index policy leaves out", () => {
  it.each([
    ["/", HomePage],
    ["/about", AboutPage],
    ["/chapter-7-income-limits", IncomeLimitsPage],
    ["/compare", ComparePage],
    ["/contact", ContactPage],
    ["/divorce-cost-by-state", DivorceByStatePage],
    ["/embed", EmbedIndexPage],
    ["/how-legal-fees-work", GuidePage],
    ["/legal-cost-statistics", StatisticsPage],
    ["/privacy", PrivacyPage],
    ["/search", SearchPage],
    ["/settlement-estimator", SettlementPage],
    ["/small-estate-affidavit", SmallEstatePage],
    ["/terms", TermsPage],
    ["/updates", UpdatesPage],
    ["404", NotFound],
  ] as const)("%s", async (_path, Page) => {
    expect(strays(await renderPage(Page as never))).toEqual([]);
  });

  it.each(STATES.map((s) => [s.slug] as const))("/%s", async (state) => {
    const html = await renderPage(StateHubPage as never, { state } as never);
    expect(strays(html)).toEqual([]);
    expect(costLinks(html).sort()).toEqual(INDEXED_PAGES.filter((p) => p.state.slug === state).map((p) => p.path).sort());
  });

  it.each(CATEGORIES.map((c) => [c.slug] as const))("/category/%s, and the cost pages of that matter", async (category) => {
    const hub = await renderPage(CategoryHubPage as never, { category } as never);
    expect(strays(hub)).toEqual([]);
    const own = INDEXED_PAGES.filter((p) => p.category.slug === category).map((p) => p.path);
    expect(costLinks(hub).sort()).toEqual(own.sort());
    for (const page of INDEXED_PAGES.filter((p) => p.category.slug === category)) {
      const html = await renderPage(StateCategoryPage as never, { state: page.state.slug, slug: `${category}-cost` } as never);
      expect(strays(html), page.path).toEqual([]);
    }
  });

  it("site search lists hubs and kept pages only", async () => {
    for (const q of ["a", "divorce", "alabama", "new", "probate", "Divorce cost in Texas"]) expect(strays((await search(q)).html), q).toEqual([]);
  });
});

describe("site search", () => {
  it("'Divorce cost in Texas', a page that is not in the index, finds the state and the matter", async () => {
    const { results } = await search("Divorce cost in Texas");
    expect(results).toEqual([
      ["/texas", "Legal Costs in Texas"],
      ["/category/divorce", "Divorce Cost by State"],
    ]);
  });

  it("a kept page comes first when the query names its state and matter", async () => {
    expect((await search("dui cost missouri")).results[0]).toEqual(["/missouri/dui-cost", "DUI / DWI Cost in Missouri"]);
  });

  it("whole names only: Arkansas does not match Kansas", async () => {
    const { results } = await search("bankruptcy in arkansas");
    expect(results.map(([href]) => href)).toEqual(["/arkansas/bankruptcy-cost", "/arkansas", "/category/bankruptcy"]);
  });

  it("an unknown term finds nothing and says so", async () => {
    const { html, results } = await search("zzzz");
    expect(results).toEqual([]);
    expect(html).toContain("No matching cost pages found");
  });
});
