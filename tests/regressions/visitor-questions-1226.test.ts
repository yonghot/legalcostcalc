import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderPage } from "./helpers/render";
import raw from "@/data/seed/costs.json";
import MatterPage from "@/app/[state]/[slug]/page";
import StatePage from "@/app/[state]/page";
import CategoryPage from "@/app/category/[category]/page";
import GuidePage from "@/app/how-legal-fees-work/page";
import SettlementPage from "@/app/settlement-estimator/page";
import { AnswerPanel } from "@/components/calculator/answer-panel";
import { SettlementEstimatorForm } from "@/components/calculator/settlement-estimator-form";
import { CATEGORIES } from "@/lib/constants/categories";
import { CASE_WORDS, casePhrase } from "@/lib/constants/case-words";
import { STATES } from "@/lib/constants/states";
import { feeRow } from "@/lib/fee-lines";
import { forgetKept, remember } from "@/lib/hooks/use-kept";
import { getCostForPage } from "@/lib/services/cost-service";
import type { Complexity } from "@/lib/types";
import { estimateSettlementNet } from "@/lib/utils/settlement-estimator";
import { toTopOfOpenPage } from "@/lib/utils/to-top-of-open-page";
import { otherCaseAmounts, pageFeeLines } from "@/lib/verified-fees";

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");
const matterPage = (state: string, matter: string) => renderPage(MatterPage, { state, slug: `${matter}-cost` });
const UPFRONT = "We have no figure for what a lawyer asks for up front.";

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
    expect(words).toContain("Estimated amount left before medical bills and liens");
    expect(words).toContain("Medical bills or liens paid out of the settlement are not subtracted.");
    expect(words).toContain("At a 25% fee: $34,100. At a 40% fee: $26,900.");
    expect(words).not.toContain("Client Net");
  });

  it("with bills, they have their own line and the number is what is left", () => {
    const words = own("1,900", "11,500");
    expect(words).toContain("$18,602");
    expect(words).toContain("$11,500 in medical bills or liens");
    expect(words).toContain("Estimated amount left for the client");
    expect(words).not.toContain("before medical bills and liens");
    expect(words).toContain("At a 25% fee: $22,600. At a 40% fee: $15,400.");
  });

  it("deductions above the settlement are told in words, with no negative amount and no other amounts", () => {
    const words = own("1,900", "40,000");
    expect(words).toContain("which is $9,898 more than the settlement");
    expect(words).not.toMatch(/[-−]\$\d/);
    expect(words).not.toContain("What changes this amount");
  });

  it("the example says what it leaves out as well, and has no lines about the visitor's amounts", () => {
    const words = text(renderToStaticMarkup(createElement(SettlementEstimatorForm)));
    expect(words).toContain("Estimated amount left before medical bills and liens");
    expect(words).not.toContain("What changes this amount");
  });

  it("result, method and notices come in that order, and the way on comes last", async () => {
    const html = await renderPage(SettlementPage as never);
    const at = ["What Is Left After Fees and Costs?", 'aria-label="Settlement estimate results"', "How the estimate works", "The signed agreement states", 'data-next-step="settlement"'].map(
      (mark) => html.replace("How Much of a Settlement Is Left After Fees and Costs?", "What Is Left After Fees and Costs?").indexOf(mark),
    );
    expect(at.every((i) => i > -1), String(at)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(html).toContain('href="/how-legal-fees-work#contingency-fees"');
    expect(html).toContain('href="/category/personal-injury"');
  });
});

describe("DUI: the page says that its figure is neither a plea price nor a trial price", () => {
  it("in every state, next to the figure, with the way to how each is billed", async () => {
    expect(STATES).toHaveLength(51);
    for (const { slug } of STATES) {
      const html = await matterPage(slug, "dui");
      const words = text(html);
      expect(words, slug).toContain("It is not a plea price or a trial price; we have no separate figure for either.");
      expect(words, slug).toContain("None of them means a plea, a trial, or a first or later offense");
      expect(words, slug).toContain("Plea or trial: a first-time misdemeanor expected to end in a plea is commonly billed as a flat fee");
      expect(words, slug).toContain("We have no figure for court fines, higher insurance premiums, or towing and impound.");
      expect(html.split('href="/how-legal-fees-work#hourly-billing"').length, slug).toBeGreaterThanOrEqual(3);
      expect(words, slug).not.toMatch(/\byou (?:should|need to)\b|\bcheapest\b/i);
    }
  }, 120_000);

  it("and the section that link opens names both, the plea and the trial", async () => {
    const html = await renderPage(GuidePage as never);
    const section = html.slice(html.indexOf('<section id="hourly-billing"')).split("</section>")[0]!;
    expect(text(section)).toContain("criminal defense that might go to trial");
    expect(text(section)).toContain("A first-time misdemeanor expected to end in a plea is commonly billed as a flat fee .");
    expect(section).toContain('href="#flat-fees"');
    expect(html).toContain('id="flat-fees"');
  });

  it("for no other matter, and with no link out of the embedded frame", async () => {
    for (const { slug } of CATEGORIES.filter((c) => c.slug !== "dui")) {
      expect(text(await matterPage("virginia", slug)), slug).not.toContain("plea price");
    }
    const cost = (await getCostForPage("dui", "VA")).find((c) => c.complexity === "moderate")!;
    const panel = renderToStaticMarkup(createElement(AnswerPanel, { cost, categoryName: "DUI / DWI", stateName: "Virginia", example: true, pending: false }));
    expect(panel).toContain("plea price");
    expect(panel).not.toContain("how-legal-fees-work");
  });
});

describe("what a lawyer asks for up front: no figure, and the page says so", () => {
  it("first in the guide's section", async () => {
    const html = await renderPage(GuidePage as never);
    const section = text(html.slice(html.indexOf('<section id="retainers"')).split("</section>")[0]!);
    expect(section).toMatch(/^ Retainers and trust accounts: where [a-z ]+ We have no figure for a typical upfront payment\./);
    expect(section).toContain("A retainer agreement should specify the deposit amount");
  });

  it.each(CATEGORIES.map((c) => c.slug))("%s", async (slug) => {
    const html = await matterPage("virginia", slug);
    const asked = ["dui", "divorce", "criminal-defense"].includes(slug);
    expect(text(html).includes(UPFRONT)).toBe(asked);
    expect(html.includes('href="/how-legal-fees-work#retainers"')).toBe(asked);
  });
});

describe("the fee list names the case its amounts belong to", () => {
  const seed = raw.map((r) => ({
    category: r.category,
    stateCode: r.state_code,
    complexity: r.complexity as Complexity,
    commonFees: r.common_fees as string[],
  }));

  it.each(CATEGORIES.map((c) => c.slug))("%s: the case, and every item that another case prices differently", async (slug) => {
    const html = await matterPage("virginia", slug);
    const section = text(html.slice(html.indexOf('<section id="common-fees"')).split("</section>")[0]!);
    if (slug === "bankruptcy") {
      expect(section).toContain("The Chapter 7 filing fee is for Chapter 7, and the two courses are priced the same for both chapters.");
      const courses = (c: Complexity) => seed.find((r) => r.category === slug && r.complexity === c)!.commonFees.filter((f) => f.includes("course"));
      expect(courses("simple")).toHaveLength(2);
      expect(courses("moderate")).toEqual(courses("simple"));
      return;
    }
    expect(section).toContain(`The amounts are the ones used for the case “${CASE_WORDS[slug]!.moderate.title}”.`);
    const costs = await getCostForPage(slug, "VA");
    const others = costs.filter((c) => c.complexity !== "moderate");
    const lines = pageFeeLines(costs).flatMap((fee) => otherCaseAmounts(fee, slug, others));
    for (const line of lines) expect(section, line).toContain(line);
    expect(section.includes("Where another case uses a different amount")).toBe(lines.length > 0);
  });

  it("immigration: a date inside a fee line is written in words", async () => {
    const words = text(await matterPage("virginia", "immigration"));
    expect(words).toContain("$675–$1,440, varies by form; as of April 1, 2024");
    expect(words).not.toMatch(/\b20\d\d-\d\d-\d\d\b/);
  });

  it("DUI: the class and the device differ by case, and the list says by how much", () => {
    const of = (complexity: Complexity) => seed.find((r) => r.category === "dui" && r.stateCode === "VA" && r.complexity === complexity)!;
    const lines = of("moderate").commonFees.flatMap((fee) => otherCaseAmounts(fee, "dui", [of("simple"), of("complex")]));
    expect(lines.map((l) => l.replace(/ with .*$/, ""))).toEqual([
      "$200–$500",
      "Alcohol treatment program, $2,000–$10,000,",
      "$1,000–$2,500",
      "$2,000–$5,000",
      "$150–$500",
    ]);
  });
});

describe("the answer's own fee list", () => {
  it.each(CATEGORIES.map((c) => c.slug))("%s: every line of the picked case, not the first four", async (slug) => {
    for (const cost of await getCostForPage(slug, "VA")) {
      const panel = text(renderToStaticMarkup(createElement(AnswerPanel, { cost, categoryName: slug, stateName: "Virginia" })));
      for (const { name } of cost.commonFees.map(feeRow)) expect(panel, `${slug} ${cost.complexity}`).toContain(name);
    }
  });

  it("immigration: the range the FAQ explains by form is the one in every fee list", async () => {
    const fees = raw.filter((r) => r.category === "immigration").map((r) => r.common_fees![0]);
    expect(fees).toHaveLength(153);
    expect(new Set(fees)).toEqual(new Set(["USCIS filing fee ($675-$1,440, varies by form; as of 2024-04-01)"]));
    expect(text(await matterPage("virginia", "immigration"))).toContain("the general filing fee for a work permit (Form I-765), for example, is lower");
  });
});

describe("figures that stand without the box that explains them", () => {
  it("every row of a state page says what its moderate case is, and the DUI row what it is not", async () => {
    for (const state of ["virginia", "wyoming"]) {
      const html = await renderPage(StatePage, { state });
      const table = html.match(/<table[\s\S]*?<\/table>/)![0];
      for (const { slug } of CATEGORIES) {
        const row = text(`<${table.slice(table.indexOf(`id="${slug}"`)).split("</tr>").slice(0, 2).join(" ")}`);
        expect(row, `${state} ${slug}`).toMatch(/Moderate range \$[\d,]+ to \$[\d,]+ /);
        expect(row, `${state} ${slug}`).toContain(casePhrase(slug, "moderate"));
        expect(row.includes("Not a plea or trial price"), `${state} ${slug}`).toBe(slug === "dui");
      }
    }
  });

  it("the DUI table of all states says it above the first row", async () => {
    const html = await renderPage(CategoryPage, { category: "dui" });
    expect(html.indexOf("Not a plea or trial price")).toBeGreaterThan(-1);
    expect(html.indexOf("Not a plea or trial price")).toBeLessThan(html.indexOf("<table"));
  });
});

describe("K65-13: a picked case does not come back alone when Back loads the page anew", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("the three choices belong to a form the browser does not refill", async () => {
    const html = await matterPage("virginia", "dui");
    const forms = html.match(/<form id="case-form"[^>]*>/g)!;
    expect(forms).toHaveLength(1);
    expect(forms[0]!.toLowerCase()).toContain('autocomplete="off"');
    const radios = html.match(/<input[^>]*type="radio"[^>]*>/g)!;
    expect(radios).toHaveLength(3);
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
  it("the matter's hub asks for the settlement first, and its table has no column that is the same in all 51 rows", async () => {
    const html = await renderPage(CategoryPage, { category: "personal-injury" });
    expect(html.indexOf('href="/settlement-estimator"')).toBeGreaterThan(-1);
    expect(html.indexOf('href="/settlement-estimator"')).toBeLessThan(html.indexOf("<table"));
    expect(text(html.slice(html.indexOf("<table")))).not.toMatch(/Attorney rate \(moderate\)|Contingency/);
    expect(text(await renderPage(CategoryPage, { category: "dui" }))).toContain("Attorney rate (moderate)");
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
