import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "./helpers/render";
import CompareLayout from "@/app/compare/layout";
import ComparePage from "@/app/compare/page";
import { GET } from "@/app/api/costs/compare/route";
import { differenceLine } from "@/components/compare/compare-result";
import { buildAnswer, totalOf, type Answer } from "@/lib/calculator-answer";
import { CATEGORIES } from "@/lib/constants/categories";
import { costPair } from "@/lib/services/cost-pair-service";
import { getLawyerRate } from "@/lib/services/lawyer-rate-service";
import { NextRequest } from "next/server";

const SCRIPT_OR_STYLE = /<(script|style)\b[\s\S]*?<\/\1>/gi;
const visibleText = (html: string) =>
  html.replace(SCRIPT_OR_STYLE, " ").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const wordCount = (html: string) => visibleText(html).split(" ").filter((w) => /[A-Za-z0-9]/.test(w)).length;

const page = renderToStaticMarkup(createElement(CompareLayout, null, createElement(ComparePage)));
const overview = page.match(/<section[^>]*aria-labelledby="compare-overview-heading"[\s\S]*?<\/section>/)?.[0] ?? "";

const answer = (state: string, matter = "divorce", hours = "12"): Answer =>
  buildAnswer(costPair(matter, state), { mode: "hours", hours, rate: null, quote: "", filing: "" })!;

describe("/compare is a tool page with server-rendered content of its own", () => {
  it("static HTML carries at least 300 words, the part below the tool at least 200", () => {
    expect(wordCount(page)).toBeGreaterThanOrEqual(300);
    expect(wordCount(overview)).toBeGreaterThanOrEqual(200);
  });

  it("links every matter page and names the federal fees with their sources", () => {
    for (const { slug } of CATEGORIES) expect(overview).toContain(`href="/category/${slug}"`);
    const words = visibleText(overview);
    expect(words).toContain("$338");
    expect(words).toContain("$313");
    expect(overview).toMatch(/href="https:\/\/[^"]*\.gov[^"]*"/);
  });

  it("shows no lawyer rate and no modeled wording before the visitor picks two states", () => {
    const words = visibleText(page).replace("results are estimates, not professional advice", ""); // the shared consent line
    for (const code of ["CA", "TX", "NY"]) expect(words).not.toContain(`$${getLawyerRate(code)} `);
    expect(words).not.toMatch(/median|modeled|estimate|typical|complexity|tier/i);
  });

  it("one hours box, two states, no choice of two matters, no personal injury by the hour", () => {
    expect(page.match(/id="hours"/g)).toHaveLength(1);
    expect(page).not.toContain("Two legal matters");
    expect(page).toContain('id="compare-state-2"');
  });
});

describe("the difference line", () => {
  it("says which state comes to more, by the difference of the two totals", () => {
    const [ca, tx] = [answer("CA"), answer("TX")];
    const gap = Math.abs(totalOf(ca) - totalOf(tx)).toLocaleString("en-US", { maximumFractionDigits: 2 });
    expect(differenceLine(ca, tx)).toContain(`$${gap}`);
    expect(differenceLine(ca, ca)).toBe("The total is the same in California and California.");
  });

  it("leaves filing fees out when only one state has a single amount", () => {
    const withFee: Answer = { ...answer("CA"), fee: { id: "f", label: "Filing fee", amount: 100, source: { label: "s", url: "https://example.gov" } } };
    const without: Answer = { ...answer("TX"), fee: null, feeNote: "varies by county" };
    expect(differenceLine(withFee, without)).toMatch(/^The lawyer's time is .+ Filing fees are left out/);
  });
});

describe("/api/costs/compare", () => {
  const call = (query: string) => GET(new NextRequest(`http://localhost/api/costs/compare?${query}`), { params: Promise.resolve({}) } as never);

  it("returns the two picked states and nothing else", async () => {
    const { data } = await (await call("states=ca,TX&category=divorce")).json();
    expect(data).toEqual([costPair("divorce", "CA"), costPair("divorce", "TX")]);
  });

  it.each(["states=CA&category=divorce", "states=CA,TX,NY&category=divorce", "states=CA,ZZ&category=divorce", "states=CA,TX", "states=CA,TX&category=x"])(
    "rejects %s",
    async (query) => {
      expect((await call(query)).status).toBe(400);
    },
  );
});
