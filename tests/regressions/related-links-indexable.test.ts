import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderPage } from "./helpers/render";
import { INDEXED_PAGES } from "@/lib/index-policy";
import { PAGE_INDEX } from "@/lib/page-index";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import StateHubPage, { generateMetadata as hubMetadata } from "@/app/[state]/page";
import StateCategoryPage from "@/app/[state]/[slug]/page";

const COST_HREF = /href="(\/[a-z-]+\/[a-z-]+-cost)"/g;

function costLinks(html: string): string[] {
  return [...new Set([...html.matchAll(COST_HREF)].map((m) => m[1]))];
}

async function renderSpoke(statePath: { state: string; slug: string }): Promise<string> {
  const { default: Page } = await import("@/app/[state]/[slug]/page");
  const element = await Page({ params: Promise.resolve(statePath) });
  return renderToStaticMarkup(createElement("div", null, element));
}

const unique = PAGE_INDEX.filter((p) => p.hasUniqueData);
const gated = PAGE_INDEX.filter((p) => !p.hasUniqueData);

describe("K10/K24: RelatedLinks only links pages that pass the index policy", () => {
  afterEach(() => {
    vi.doUnmock("@/data/index-policy.json");
    vi.resetModules();
  });

  it("with the shipped policy 'other legal costs' omit a matter the state has no passing page for", async () => {
    const missing = gated[0];
    const own = unique.find((p) => p.state.code === missing.state.code)!;
    const html = await renderPage(StateCategoryPage, { state: own.state.slug, slug: `${own.category.slug}-cost` });
    const linked = costLinks(html);
    expect(linked.length).toBeGreaterThan(0);
    expect(linked).not.toContain(missing.path);
  });

  it("with the shipped policy 'in other states' omit a state with no passing page for the matter", async () => {
    const earlyIndex = (code: string) => STATES.findIndex((s) => s.code === code);
    const missing = gated.find((p) => earlyIndex(p.state.code) < 6)!;
    const own = unique.find((p) => p.category.slug === missing.category.slug && earlyIndex(p.state.code) > 6)!;
    const html = await renderPage(StateCategoryPage, { state: own.state.slug, slug: `${own.category.slug}-cost` });
    const linked = costLinks(html);
    expect(linked.length).toBeGreaterThan(0);
    expect(linked).not.toContain(missing.path);
  });

  it("with an injected keep policy the related blocks name only kept pages and the hub link still covers every state", async () => {
    const own = unique.find((p) => p.state.slug === "california" && p.category.slug === "divorce")!;
    const keptOther = [
      unique.find((p) => p.state.slug === "california" && p.category.slug === "dui")!,
      unique.find((p) => p.state.slug === "texas" && p.category.slug === "divorce")!,
    ];
    const keep = [own.path, ...keptOther.map((p) => p.path)];
    vi.resetModules();
    vi.doMock("@/data/index-policy.json", () => ({ default: { keep, noindex: [], exceptions: [] } }));

    const html = await renderSpoke({ state: own.state.slug, slug: `${own.category.slug}-cost` });
    const linked = costLinks(html).filter((href) => href !== own.path);
    expect(linked.sort()).toEqual(keptOther.map((p) => p.path).sort());

    expect(html).toContain("View all 50 states and DC");
    expect(html).toContain('href="/category/divorce"');
  });
});

describe("K10/K20: state hubs state the number of matters they list", () => {
  it.each(STATES.map((s) => [s.slug, s.code] as const))("%s: text count equals the number of rows, and only kept pages are linked", async (slug, code) => {
    const linked = INDEXED_PAGES.filter((p) => p.state.code === code).length;
    const html = await renderPage(StateHubPage, { state: slug });
    const listed = html.match(/<tbody[\s\S]*?<\/tbody>/)![0].match(/scope="row"/g)!.length;
    expect(listed).toBe(CATEGORIES.length);
    const text = html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const stated = text.match(/legal costs for (\d+) (?:common )?matter types? in/);
    expect(stated, slug).not.toBeNull();
    expect(Number(stated![1])).toBe(listed);
    expect((html.match(/<tbody[\s\S]*?<\/tbody>/)![0].match(/href="[^"]+-cost"/g) ?? []).length).toBe(linked);
    const meta = await hubMetadata({ params: Promise.resolve({ state: slug }) });
    const description = String(meta.description);
    expect(description).toMatch(/^(?:Compare legal costs across \d+ matter types|Legal costs(?: for \d+ matter types)?) in /);
    for (const m of description.matchAll(/(\d+) matter types?/g)) expect(Number(m[1])).toBe(listed);
  });
});
