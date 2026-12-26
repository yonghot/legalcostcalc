import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderPage } from "./helpers/render";
import MatterPage from "@/app/[state]/[slug]/page";
import StatePage from "@/app/[state]/page";
import CategoryPage from "@/app/category/[category]/page";
import AboutPage from "@/app/about/page";
import ByStatePage from "@/app/divorce-cost-by-state/page";
import { AnswerPanel } from "@/components/calculator/answer-panel";
import { CaseChooser } from "@/components/calculator/case-chooser";
import { CostCalculator } from "@/components/calculator/cost-calculator";
import { NextSteps } from "@/components/calculator/next-steps";
import { CompareTool } from "@/components/compare/compare-tool";
import { Footer } from "@/components/layout/footer";
import { CASE_WORDS } from "@/lib/constants/case-words";
import { CATEGORIES } from "@/lib/constants/categories";
import { figureBasis } from "@/lib/constants/matter-basis";
import { STATES } from "@/lib/constants/states";
import { rangeText, splitFeeLine } from "@/lib/fee-lines";
import { forgetKept, remember } from "@/lib/hooks/use-kept";
import { hasPublishedDivorceFact } from "@/lib/services/divorce-court-facts-service";
import { getCostForPage } from "@/lib/services/cost-service";
import { aOrAn, proseState } from "@/lib/utils/format";

const plain = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
const REPAID = "It does not include what is repaid to creditors.";
const COURT_FACTS = "Court filing fee and residency rule in each state";
const MATTERS = CATEGORIES.map((c) => c.slug);

const pages = new Map<string, string>();
beforeAll(async () => {
  for (const { slug: state } of STATES)
    for (const matter of MATTERS)
      pages.set(`${state}/${matter}`, await renderPage(MatterPage, { state, slug: `${matter}-cost` }));
}, 240_000);
const bankruptcy = () => STATES.map((s) => pages.get(`${s.slug}/bankruptcy`)!);
const wrongOn = (check: (html: string, key: string) => boolean) => [...pages].filter(([key, html]) => !check(html, key)).map(([key]) => key);

describe("bankruptcy: when each cost comes up", () => {
  const section = (html: string) => html.match(/<section id="when-costs-come-up"[\s\S]*?<\/section>/)?.[0] ?? "";

  it("stands on all 51 bankruptcy pages after the court fees and on no other", () => {
    for (const html of bankruptcy()) {
      expect(html.indexOf('id="when-costs-come-up"')).toBeGreaterThan(html.indexOf('id="court-fees"'));
    }
    expect(wrongOn((html, key) => html.includes('id="when-costs-come-up"') === key.endsWith("/bankruptcy"))).toEqual([]);
  });

  it("prints the two court fees in the order the costs come up", () => {
    for (const html of bankruptcy()) {
      const body = plain(section(html)).replace(/ (?=\$)/g, "");
      expect(body).toContain("With the filing: court fee for Chapter 7$338");
      expect(body).toContain("With the filing: court fee for Chapter 13$313");
    }
  });

  it("says what is not known, and links the four court pages it was read from", () => {
    const html = section(bankruptcy()[0]!);
    expect(plain(html)).toContain("depends on the fee agreement. We have no figure for it.");
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]!);
    expect(links).toHaveLength(4);
    for (const link of links) expect(link).toMatch(/^https:\/\/www\.uscourts\.gov\/court-programs\//);
  });

});

describe("bankruptcy: the Chapter 7 fee waiver", () => {
  const section = (html: string) => html.match(/<section id="chapter-7-waiver"[\s\S]*?<\/section>/)?.[0] ?? "";
  const body = (slug: string) => plain(section(pages.get(`${slug}/bankruptcy`)!)).replace(/ (?=\$)/g, "");

  it("stands on all 51 bankruptcy pages and on no other", () => {
    expect(wrongOn((html, key) => html.includes("chapter-7-waiver") === key.endsWith("/bankruptcy"))).toEqual([]);
  });

  it("prints the federal courts' 2026 table: one line for 49 places, Alaska and Hawaii their own", () => {
    for (const { code, slug } of STATES) {
      const [place, one, four, eight, step] =
        code === "AK"
          ? ["Alaska", "2,493.75", "5,156.25", "8,706.25", "887.50"]
          : code === "HI"
            ? ["Hawaii", "2,295.00", "4,743.75", "8,008.75", "816.25"]
            : ["48 states and D.C.", "1,995.00", "4,125.00", "6,965.00", "710.00"];
      expect(body(slug), slug).toContain(`Monthly income line for the waiver, ${place}, 2026`);
      for (const cell of [`1 person$${one}`, `4 people$${four}`, `8 people$${eight}`, `Each person more$${step}`]) expect(body(slug), `${slug}: ${cell}`).toContain(cell);
    }
  });

  it("counts the family's combined income, and says that the court decides", () => {
    expect(body("california")).toContain("A court may waive the$338 fee if a family's monthly income is less than 150% of the poverty line for its size and the fee cannot be paid in installments.");
    expect(body("california")).toContain("the court decides");
    expect(body("california")).toContain("Chapter 7 cases, not Chapter 13");
    expect(body("california")).toContain("Social Security, unemployment, support and pensions, and regular help with household expenses from other people");
    expect(body("california")).toContain("A spouse who is separated and not filing is left out of both.");
  });

  it("covers a lawyer already paid, the two courses and a denial, and nothing on the page says that every filer pays the court fee", () => {
    expect(body("florida")).toContain("That does not rule out a waiver, but a waiver does not cover the lawyer's fee.");
    expect(body("florida")).toContain("Their providers must serve people whether or not they can pay.");
    expect(body("florida")).toContain("does not get a discharge");
    expect(plain(pages.get("florida/bankruptcy")!)).toContain("A filer pays a federal court filing fee, unless a court waives it in Chapter 7,");
    expect([...section(bankruptcy()[0]!).matchAll(/href="([^"]+)"/g)].map((m) => new URL(m[1]!).host)).toEqual([
      ...Array(4).fill("www.uscourts.gov"),
      ...Array(2).fill("www.govinfo.gov"),
    ]);
  });
});

describe("every link to a part of the page leads to a part that is there", () => {
  it("on all matter pages, the disclaimer in the footer included", () => {
    const footer = renderToStaticMarkup(createElement(Footer));
    expect(
      wrongOn((html) => [...html.matchAll(/href="#([^"]+)"/g)].every(([, id]) => (html + footer).includes(`id="${id}"`))),
    ).toEqual([]);
  });
});

describe("divorce: the court filing fee and the residency rule are found from where the question comes up", () => {
  it("in the next steps of all 51 divorce pages and of no other matter", () => {
    expect(
      wrongOn((html, key) => {
        const steps = html.match(/<section[^>]*data-next-step="answer"[\s\S]*?<\/section>/)![0];
        return steps.includes(`<a href="/divorce-cost-by-state"`) === key.endsWith("/divorce") && steps.includes(COURT_FACTS) === key.endsWith("/divorce");
      }),
    ).toEqual([]);
  });

  it("above the table of the matter's own by-state page", async () => {
    const html = await renderPage(CategoryPage, { category: "divorce" });
    const at = html.indexOf(COURT_FACTS);
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeLessThan(html.indexOf("<table"));
    expect(await renderPage(CategoryPage, { category: "dui" })).not.toContain(COURT_FACTS);
  });

  it("under the divorce row of a state page, where the page has the entry", async () => {
    let linked = 0;
    for (const { slug, code, name } of STATES) {
      const html = await renderPage(StatePage, { state: slug });
      const link = html.match(/<a href="#divorce-court-facts"[^>]*>([^<]+)<\/a>/);
      expect(Boolean(link), slug).toBe(hasPublishedDivorceFact(code));
      if (!link) continue;
      linked++;
      expect(link[1]).toBe(`Court filing fee and residency rule in ${proseState(name)}`);
      expect(html).toContain('id="divorce-court-facts"');
    }
    expect(linked).toBeGreaterThan(20);
  });
});

describe("the link to the comparison brings the state and the matter along", () => {
  afterEach(() => {
    forgetKept();
    vi.unstubAllGlobals();
  });
  type Clickable = { href?: string; onClick?: () => void; children?: ReactNode };
  const compareLink = (node: ReactNode): Clickable | undefined => {
    if (Array.isArray(node)) return node.map(compareLink).find(Boolean);
    if (!isValidElement(node)) return undefined;
    const { props } = node as ReactElement<Clickable>;
    return props.href === "/compare" ? props : compareLink(props.children);
  };
  const form = () => plain(renderToStaticMarkup(createElement(CompareTool)));

  it("in the page's memory only: the address and the count stay without them", async () => {
    const sent: unknown[][] = [];
    vi.stubGlobal("window", { localStorage: { getItem: () => null }, gtag: (...args: unknown[]) => sent.push(args) });
    remember("compare|mode", "categories");
    remember("compare|state-2", "TX");
    const side = async (code: string, name: string) => ({ stateCode: code, stateName: name, costs: await getCostForPage("dui", code) });
    remember("compare|states", { category: "dui", states: [await side("OH", "Ohio"), await side("TX", "Texas")] });
    expect(form()).toContain("Your choice: DUI / DWI in Ohio and Texas");

    const link = compareLink(
      NextSteps({ categorySlug: "divorce", categoryName: "Divorce", state: { code: "CA", name: "California" } }),
    )!;
    expect(link.children).toBe("Compare California with another state");
    link.onClick!();
    const shown = form();
    expect(shown).toContain("California");
    expect(shown).toContain("Divorce");
    expect(shown).not.toMatch(/Texas|Your choice/);
    expect(JSON.stringify(sent)).not.toMatch(/"CA"|California|divorce/i);
    expect(JSON.stringify(sent)).toContain('"link_url":"/compare"');
  });

  it("a comparison of two states for divorce leads on to the court fees and residency rules", async () => {
    const compared = async (matter: string) => {
      const side = async (code: string, name: string) => ({ stateCode: code, stateName: name, costs: await getCostForPage(matter, code) });
      remember("compare|states", { category: matter, states: [await side("CA", "California"), await side("NV", "Nevada")] });
      return renderToStaticMarkup(createElement(CompareTool));
    };
    expect(await compared("divorce")).toMatch(new RegExp(`<a href="/divorce-cost-by-state"[^>]*>${COURT_FACTS}</a>`));
    expect(await compared("dui")).not.toContain("/divorce-cost-by-state");
  });
});
