import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderPage } from "./helpers/render";
import MatterPage from "@/app/[state]/[slug]/page";
import StatePage from "@/app/[state]/page";
import CategoryPage from "@/app/category/[category]/page";
import GuidePage from "@/app/how-legal-fees-work/page";
import SettlementPage from "@/app/settlement-estimator/page";
import { SettlementEstimatorForm } from "@/components/calculator/settlement-estimator-form";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { forgetKept, remember } from "@/lib/hooks/use-kept";
import { estimateSettlementNet } from "@/lib/utils/settlement-estimator";
import { toTopOfOpenPage } from "@/lib/utils/to-top-of-open-page";

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");
const matterPage = (state: string, matter: string) => renderPage(MatterPage, { state, slug: `${matter}-cost` });

describe("settlement estimator: what the big number leaves out is said, or subtracted", () => {
  afterEach(forgetKept);
  const own = (costs: string, bills: string, pct = "33.33") => {
    remember("settlement|gross", "48,000");
    remember("settlement|pct", pct);
    remember("settlement|costs", costs);
    remember("settlement|bills", bills);
    const read = (t: string) => Number(t.replace(/,/g, ""));
    remember(
      "settlement|output",
      estimateSettlementNet({ grossSettlement: 48_000, contingencyPct: read(pct), caseCosts: read(costs), medicalBills: read(bills) }),
    );
    return text(renderToStaticMarkup(createElement(SettlementEstimatorForm)));
  };

  it("without bills, the label and the line below the number say they are not subtracted", () => {
    const words = own("1,900", "0");
    expect(words).toContain("$30,102");
    expect(words).toContain("Amount left before medical bills and liens");
    expect(words).toContain("Medical bills or liens paid out of the settlement are not subtracted unless you enter them.");
    expect(words).toContain("Taken after costs, the fee is");
    expect(words).not.toContain("Client Net");
  });

  it("with bills, they have their own line and the number is what is left", () => {
    const words = own("1,900", "11,500");
    expect(words).toContain("$18,602");
    expect(words).toContain("$11,500 in medical bills or liens");
    expect(words).toContain("Amount left for the client");
    expect(words).not.toContain("before medical bills and liens");
  });

  it("deductions above the settlement are told in words, with no negative amount and no other amounts", () => {
    const words = own("1,900", "40,000");
    expect(words).toContain("which is $9,898 more than the settlement");
    expect(words).not.toMatch(/[-−]\$\d/);
    expect(words).not.toContain("What changes this amount");
  });

  it("the example says what it leaves out as well, and has no lines about the visitor's amounts", () => {
    const words = text(renderToStaticMarkup(createElement(SettlementEstimatorForm)));
    expect(words).toContain("Amount left before medical bills and liens");
    expect(words).not.toContain("What changes this amount");
  });

  it("result, method and notices come in that order, and the way on comes last", async () => {
    const html = await renderPage(SettlementPage as never);
    const at = ["What Is Left After Fees and Costs?", 'aria-label="Settlement results"', "The signed agreement states", 'data-next-step="settlement"'].map(
      (mark) => html.replace("How Much of a Settlement Is Left After Fees and Costs?", "What Is Left After Fees and Costs?").indexOf(mark),
    );
    expect(at.every((i) => i > -1), String(at)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(html).toContain('href="/how-legal-fees-work#contingency-fees"');
    expect(html).toContain('href="/category/personal-injury"');
  });
});

describe("what a lawyer asks for up front: no figure, and the page says so", () => {
  it("first in the guide's section", async () => {
    const html = await renderPage(GuidePage as never);
    const section = text(html.slice(html.indexOf('<section id="retainers"')).split("</section>")[0]!);
    expect(section).toMatch(/^ Retainers and trust accounts: where [a-z ]+ We have no figure for a typical upfront payment\./);
    expect(section).toContain("A retainer agreement should specify the deposit amount");
  });

});

describe("K65-13: a picked case does not come back alone when Back loads the page anew", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("the choices belong to a form the browser does not refill", async () => {
    const html = await matterPage("virginia", "dui");
    const forms = html.match(/<form id="case-form"[^>]*>/g)!;
    expect(forms).toHaveLength(1);
    expect(forms[0]!.toLowerCase()).toContain('autocomplete="off"');
    const radios = html.match(/<input[^>]*type="radio"[^>]*>/g)!;
    expect(radios).toHaveLength(2);
    for (const radio of radios) expect(radio).toContain('form="case-form"');
  });

  it("Safari, which resets such a form, finds the attribute gone", async () => {
    vi.resetModules();
    const on = new Map<string, () => void>();
    const form = { removeAttribute: vi.fn() };
    vi.stubGlobal("window", { addEventListener: (type: string, run: () => void) => on.set(type, run) });
    vi.stubGlobal("document", { querySelectorAll: () => [form] });
    await import("@/lib/hooks/use-early-input");
    on.get("pagehide")!();
    expect(form.removeAttribute).toHaveBeenCalledWith("autocomplete");
  });
});

describe("personal injury: the two pages lead to each other", () => {
  it("the matter's hub asks for the settlement first, above its table", async () => {
    const html = await renderPage(CategoryPage, { category: "personal-injury" });
    expect(html.indexOf('href="/settlement-estimator"')).toBeGreaterThan(-1);
    expect(html.indexOf('href="/settlement-estimator"')).toBeLessThan(html.indexOf("<table"));
  });

  it("a state without its own page opens the state page at the matter's row", async () => {
    const html = await renderPage(CategoryPage, { category: "personal-injury" });
    const links = [...html.matchAll(/href="\/([a-z-]+)#personal-injury"/g)].map((m) => m[1]!);
    expect(links.length).toBeGreaterThan(10);
    const state = await renderPage(StatePage, { state: links[0]! });
    expect(state.match(/id="personal-injury"/g)).toHaveLength(1);
  });
});

describe("K65-19: a menu or footer link to the open page goes to its top", () => {
  afterEach(() => vi.unstubAllGlobals());
  const press = (address: string, href: string, more: object = {}, inside = true) => {
    const scrollTo = vi.fn();
    const pushState = vi.fn();
    vi.stubGlobal("window", { location: { href: address }, history: { state: { __NA: true, kept: 1 }, pushState }, scrollTo });
    const preventDefault = vi.fn();
    const link = { href, target: "", closest: () => (inside ? {} : null) };
    toTopOfOpenPage({ target: { closest: () => link }, button: 0, preventDefault, ...more } as never);
    return { stopped: preventDefault.mock.calls.length, scrolled: scrollTo.mock.calls, pushed: pushState.mock.calls };
  };
  const PAGE = "https://legalcostcalc.co/compare";

  it("scrolls instead of asking for the page again, and takes a # out of the address", () => {
    expect(press(PAGE, PAGE)).toEqual({ stopped: 1, scrolled: [[{ top: 0, behavior: "instant" }]], pushed: [] });
    expect(press(`${PAGE}#disclaimer`, PAGE).pushed).toEqual([[{ __NA: undefined, kept: 1 }, "", PAGE]]);
  });

  it("leaves every other press alone", () => {
    for (const other of [
      press(PAGE, "https://legalcostcalc.co/about"),
      press(PAGE, `${PAGE}#disclaimer`),
      press(PAGE, PAGE, { ctrlKey: true }),
      press(PAGE, PAGE, { button: 1 }),
      press(PAGE, PAGE, {}, false),
    ]) {
      expect(other).toEqual({ stopped: 0, scrolled: [], pushed: [] });
    }
    const source = readFileSync(join(process.cwd(), "src/components/shared/back-after-anchor.tsx"), "utf8");
    expect(source).toContain('window.addEventListener("click", toTopOfOpenPage, true)');
  });
});
