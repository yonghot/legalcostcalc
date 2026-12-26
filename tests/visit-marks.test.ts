import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderPage } from "./regressions/helpers/render";
import ComparePage from "@/app/compare/page";
import HomePage from "@/app/page";
import MatterPage from "@/app/[state]/[slug]/page";
import PrivacyPage from "@/app/privacy/page";
import SearchPage from "@/app/search/page";
import SettlementPage from "@/app/settlement-estimator/page";
import StatePage from "@/app/[state]/page";
import { VISIT_FIELD as COMPARE_FIELD } from "@/components/compare/comparison-form";
import { trackEvent } from "@/lib/analytics";
import { trackPartnerClick } from "@/lib/partner-click";
import * as visit from "@/lib/visit-events";
import { MATTER_FACT_GROUPS, PAYING_LESS, STATE_FACT_GROUPS } from "@/lib/constants/fact-groups";

interface Tag {
  name: string;
  attrs: Record<string, string>;
  inside: Tag[];
  text: string;
}

function tags(html: string): Tag[] {
  const open: Tag[] = [];
  const all: Tag[] = [];
  for (const m of html.matchAll(/<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|[^">])*)>/gi)) {
    const [whole, close, name, rest] = m as unknown as [string, string, string, string];
    if (close) {
      while (open.length > 0 && open.pop()!.name !== name);
      continue;
    }
    const attrs = Object.fromEntries([...rest.matchAll(/([a-z-]+)="([^"]*)"/gi)].map((a) => [a[1]!, a[2]!]));
    const text = html.slice(m.index + whole.length).split(`</${name}>`)[0]!.replace(/<[^>]+>/g, " ").trim();
    const tag = { name, attrs, inside: [...open], text };
    all.push(tag);
    if (!rest.endsWith("/")) open.push(tag);
  }
  return all;
}

const around = (tag: Tag, attr: string) => [tag, ...[...tag.inside].reverse()].find((t) => attr in t.attrs)?.attrs[attr];
/** The main button, and the one that only unfolds the two lists. */
const UNNAMED = /^(Show the cost|Estimate My Net|Compare|Change|Search)$/;

const PAGES = {
  "/": () => renderPage(HomePage as never),
  "/california/divorce-cost": () => renderPage(MatterPage as never, { state: "california", slug: "divorce-cost" } as never),
  "/settlement-estimator": () => renderPage(SettlementPage as never),
  "/compare": () => renderPage(ComparePage as never),
  "/search": () => renderPage(SearchPage as never),
};

const FIELDS: Record<keyof typeof PAGES, [string, string[]]> = {
  "/": ["cost_calculator", ["matter", "state", "filing", "mode", "hours", "rate", "quote", "terms"]],
  "/california/divorce-cost": ["cost_calculator", ["matter", "state", "filing", "mode", "hours", "rate", "quote", "terms"]],
  "/settlement-estimator": ["settlement_estimator", ["settlement", "fee_percent", "case_costs", "medical_bills", "terms"]],
  "/compare": ["compare", ["mode", "first_side", "second_side", "same_for_both", "terms"]],
  "/search": ["site_search", ["words"]],
};

describe("every box of a calculator has a fixed name", () => {
  it.each(Object.entries(PAGES) as [keyof typeof PAGES, () => Promise<string>][])("%s", async (path, render) => {
    const all = tags(await render());
    const [calc, fields] = FIELDS[path];
    expect(all.filter((t) => "data-visit-calc" in t.attrs).map((t) => t.attrs["data-visit-calc"])).toEqual([calc]);
    const boxes = all.filter((t) => /^(input|select|textarea|button)$/.test(t.name) && around(t, "data-visit-calc"));
    expect(boxes.length).toBeGreaterThan(path === "/search" ? 1 : 4);
    expect(boxes.filter((t) => !around(t, "data-visit-field") && !UNNAMED.test(t.text)).map((t) => t.text || t.attrs.id)).toEqual([]);
    expect([...new Set(all.filter((t) => around(t, "data-visit-calc")).flatMap((t) => t.attrs["data-visit-field"] ?? []))]).toEqual(fields);
    if (path !== "/compare" && path !== "/search") expect(all.filter((t) => t.attrs["data-visit-answer"] === calc)).toHaveLength(1);
  });
});

it("the two ways to compare use the same names, so a name never tells which one was chosen", () => {
  const names = Object.values(COMPARE_FIELD);
  expect(names.slice(0, 3)).toEqual(["first_side", "second_side", "same_for_both"]);
  expect(names.slice(3)).toEqual(names.slice(0, 3));
});

it("a list is drawn outside its box, so it carries the box's name and its calculator itself", () => {
  const marks = (file: string) => {
    const source = readFileSync(`src/components/${file}.tsx`, "utf8");
    const lists = source.split("<div data-visit-field=").slice(1).filter((part) => part.includes("<SelectContent"));
    expect(source.match(/<SelectContent/g), file).toHaveLength(lists.length);
    return lists.map((part) => [part.split(" ")[0], ...(part.match(/<SelectContent data-visit-calc="(\w+)" data-visit-field=(\S+)>/)?.slice(1) ?? [])]);
  };
  expect(marks("calculator/place-lists")).toEqual([['"matter"', "cost_calculator", '"matter"'], ['"state"', "cost_calculator", '"state"']]);
  expect(marks("compare/comparison-form")).toEqual([["{VISIT_FIELD[id]}", "compare", "{VISIT_FIELD[id]}"]]);
});

const sections = async (html: Promise<string>) =>
  tags(await html).flatMap((t) => t.attrs["data-visit-section"] ?? (t.name === "section" && t.attrs.id) ?? []).filter(Boolean);

// Official-figure groups stand only where a state has the figure; every other part is the same in all states.
const GROUP_IDS = new Set(
  [...Object.values(MATTER_FACT_GROUPS).flat(), ...STATE_FACT_GROUPS, PAYING_LESS].map((group) => group.id),
);
const fixed = (names: string[]) => names.filter((name) => !GROUP_IDS.has(name));

describe("the parts of a page have the same names whatever its state or matter", () => {
  it("home, settlement and compare", async () => {
    expect((await sections(PAGES["/"]())).slice(0, 3)).toEqual(["top", "calculator", "answer"]);
    expect(await sections(PAGES["/settlement-estimator"]())).toEqual(["top", "calculator", "answer", "how-it-works", "next-steps"]);
    expect((await sections(PAGES["/compare"]())).slice(0, 2)).toEqual(["top", "calculator"]);
  });

  it("matter pages and state pages", async () => {
    const matter = (state: string, slug: string) => sections(renderPage(MatterPage as never, { state, slug } as never));
    for (const slug of ["divorce-cost", "dui-cost", "bankruptcy-cost"]) {
      const california = await matter("california", slug);
      expect(california.slice(0, 3), slug).toEqual(["top", "calculator", "answer"]);
      expect(fixed(await matter("ohio", slug)), slug).toEqual(fixed(california));
    }
    const state = (slug: string) => sections(renderPage(StatePage as never, { state: slug } as never));
    expect(fixed(await state("ohio"))).toEqual(fixed(await state("california")));
  });
});

describe("what goes out", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("trackEvent tells the visit counter first, also before the Google tag is there", () => {
    const note = vi.spyOn(visit, "noteEvent");
    vi.stubGlobal("window", {});
    trackEvent("calculator_complete", { calc_type: "divorce" });
    expect(note).toHaveBeenCalledWith("calculator_complete");
  });

  it("a partner click names the partner and the place, a call too", () => {
    const gtag = vi.fn();
    vi.stubGlobal("window", { gtag, localStorage: { getItem: () => null } });
    trackPartnerClick("https://go.example.com/a?b=1", "legalzoom", "list");
    trackPartnerClick("tel:+18005550100", "call", "button");
    expect(gtag.mock.calls.map((c) => c[2])).toEqual([
      expect.objectContaining({ link_domain: "go.example.com", link_type: "affiliate", partner: "legalzoom", place: "list" }),
      expect.objectContaining({ link_domain: "tel", link_type: "affiliate", partner: "call", place: "button" }),
    ]);
    for (const file of ["monetization/ResultMonetization", "shared/affiliate-cta"]) {
      const source = readFileSync(`src/components/${file}.tsx`, "utf8");
      expect(source.match(/onClick=\{\(\) => trackPartnerClick\(/g)?.length, file).toBe(source.match(/<a$/gm)?.length);
    }
  });

  it("every way a press ends without an answer is counted, a failed request is not", () => {
    const calls = (file: string) => [...readFileSync(`src/components/${file}.tsx`, "utf8").matchAll(/calcBlocked\((?:"([a-z]+)"|([a-z.]+)), (.+)\);/g)].map((m) => [m[1] ?? m[2], m[3]]);
    expect(calls("compliance/TermsGate")).toEqual([["terms", '"terms"']]);
    expect(calls("calculator/cost-calculator")).toEqual([
      ["unmatched", '"state"'],
      ["missing", 'missing === "category" ? "matter" : "state"'],
      ["wrong.reason", "wrong.box"],
    ]);
    expect(calls("calculator/settlement-estimator-form")).toEqual([["invalid", "VISIT_FIELD[unread]"], ["missing", "VISIT_FIELD.gross"]]);
    expect(calls("compare/compare-tool")).toEqual([["missing", "VISIT_FIELD[missing]!"]]);
    expect(calls("shared/site-search")).toEqual([["unmatched", '"words"']]);
    expect(readFileSync("src/components/calculator/cost-calculator.tsx", "utf8")).toMatch(/if \(show && !pair\.rate\) calcBlocked/);
  });

  it("the privacy page says what is counted and what is not", async () => {
    const words = (await renderPage(PrivacyPage)).replace(/\s+/g, " ");
    expect(words).toContain("We also count which parts of a page were on screen, which boxes of a calculator were used, and where a visit stopped.");
    expect(words).toContain("never what you typed or selected");
  });
});
