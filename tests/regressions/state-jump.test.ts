import { describe, expect, it, vi } from "vitest";
import { createElement, type ChangeEvent, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderPage } from "./helpers/render";
import CategoryHubPage from "@/app/category/[category]/page";
import DivorceCostByStatePage from "@/app/divorce-cost-by-state/page";
import IncomeLimitsPage from "@/app/chapter-7-income-limits/page";
import SmallEstatePage from "@/app/small-estate-affidavit/page";
import { StateJump } from "@/components/seo/state-jump";
import { MATTER_TABLE_FACTS } from "@/lib/constants/fact-groups";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/analytics", async (original) => ({ ...(await original<object>()), trackEvent }));

const SINGLE: Record<string, unknown> = {
  "/divorce-cost-by-state": DivorceCostByStatePage,
  "/chapter-7-income-limits": IncomeLimitsPage,
  "/small-estate-affidavit": SmallEstatePage,
};
const values = (html: string) => [...html.match(/<select id="state-jump"[\s\S]*?<\/select>/)![0].matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)].map((m) => [m[1]!, m[2]!] as const);

describe("the list above a table of all states", () => {
  const withTable = CATEGORIES.map((c) => c.slug).filter((slug) => (MATTER_TABLE_FACTS[slug] ?? []).length > 0);

  it.each([...Object.keys(SINGLE), ...withTable.map((slug) => `/category/${slug}`)])("%s: every choice has exactly one line to go to, and it names that state", async (path) => {
    const html = SINGLE[path] ? await renderPage(SINGLE[path] as never) : await renderPage(CategoryHubPage, { category: path.split("/")[2]! });
    const choices = values(html);
    expect(choices).toHaveLength(STATES.length);
    expect(choices.map(([, name]) => name)).toEqual([...STATES].map((s) => s.name).sort((a, b) => a.localeCompare(b)));
    for (const [slug, name] of choices) {
      const targets = [...html.matchAll(new RegExp(`\\sid="${slug}"`, "g"))];
      expect(targets, `${path}#${slug}`).toHaveLength(1);
      expect(html.slice(targets[0]!.index).match(/>([^<]+)</)![1], `${path}#${slug}`).toBe(name);
    }
    expect(html.indexOf('id="state-jump"')).toBeLessThan(html.indexOf('id="alabama"'));
  });

  it("a matter without a table of states has no list", async () => {
    expect(await renderPage(CategoryHubPage, { category: "immigration" })).not.toContain("state-jump");
  });

  it("puts the state in the address, and scrolls again when it is there already", () => {
    const drawn: unknown[] = [];
    renderToStaticMarkup(createElement(() => void drawn.push(StateJump({}))));
    const scrollIntoView = vi.fn();
    const location = { hash: "" };
    vi.stubGlobal("window", { location });
    vi.stubGlobal("document", { getElementById: (id: string) => (id === "texas" ? { scrollIntoView } : null) });
    const list = (drawn[0] as ReactElement<{ children: ReactElement<{ onChange: (e: ChangeEvent<HTMLSelectElement>) => void }>[] }>).props.children[1]!;
    const choose = (value: string) => list.props.onChange({ target: { value } } as ChangeEvent<HTMLSelectElement>);
    choose("texas");
    expect(location.hash).toBe("texas");
    expect(scrollIntoView).not.toHaveBeenCalled();
    location.hash = "#texas";
    choose("texas");
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenLastCalledWith("related_click", { link_module: "state_jump", link_url: "#texas" });
    vi.unstubAllGlobals();
  });
});
