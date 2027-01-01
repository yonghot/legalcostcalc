/**
 * The calculator: hours x the state's average rate + the government filing fee, the visitor's own numbers only.
 * The example before a press says it is one, no ad sits near the choices, and the calculator never writes consent.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { renderPage } from "./regressions/helpers/render";
import HomePage from "@/app/page";
import { GET } from "@/app/api/costs/route";
import { CostCalculator } from "@/components/calculator/cost-calculator";
import { AnswerDetails, AnswerPanel } from "@/components/calculator/answer-panel";
import { amongPosted, buildAnswer, entryProblem, exampleAnswer, money, totalOf, type Entries } from "@/lib/calculator-answer";
import { RATE_CREDIT } from "@/lib/constants/costs";
import { STATES } from "@/lib/constants/states";
import { forgetKept, remember } from "@/lib/hooks/use-kept";
import { costPair } from "@/lib/services/cost-pair-service";
import { getLawyerRate, LAWYER_RATE_SOURCE } from "@/lib/services/lawyer-rate-service";
import { postedFees } from "@/lib/services/posted-fees-service";

const text = (html: string) => html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const entries = (more: Partial<Entries> = {}): Entries => ({ mode: "hours", hours: "12", rate: null, quote: "", filing: "", ...more });
const calculator = (category: string, state: string, more: object = {}) =>
  renderToStaticMarkup(
    createElement(CostCalculator, { initialCategory: category, initialState: state, pair: costPair(category, state), ...more }),
  );
const input = (html: string, id: string) => html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))![0];
const answerOf = (category: string, state: string, more: Partial<Entries> = {}) => buildAnswer(costPair(category, state), entries(more))!;
const panel = (category: string, state: string, more: Partial<Entries> = {}) =>
  text(renderToStaticMarkup(createElement(AnswerPanel, { answer: answerOf(category, state, more), kind: "yours" })));

describe("the arithmetic on screen", () => {
  it("is hours x the state's average rate + the court's fee, each on its own line", () => {
    const rate = getLawyerRate("TX")!;
    const shown = panel("bankruptcy", "TX");
    expect(shown).toContain(`Lawyer: 12 hours at $${rate}`);
    expect(shown).toContain(money(12 * rate));
    expect(shown).toContain("Chapter 7 filing fee");
    expect(shown).toContain("$338");
    expect(shown).toContain(money(12 * rate + 338));
    expect(shown).toContain(RATE_CREDIT.label);
    expect(panel("bankruptcy", "TX", { filing: "filing-fee-chapter-13" })).toContain(money(12 * rate + 313));
  });

  it("takes the visitor's own rate, then says nothing about the average", () => {
    const shown = panel("bankruptcy", "TX", { rate: "$1,000", hours: "2.5" });
    expect(shown).toContain("Lawyer: 2.5 hours at $1,000");
    expect(shown).toContain("$2,838");
    expect(shown).not.toContain("Average lawyer rate");
  });

  it("with a quote: quote + fee, and what the quote equals at the average", () => {
    const rate = getLawyerRate("NJ")!;
    const shown = panel("immigration", "NJ", { mode: "quote", quote: "3,500", hours: "", rate: "999", filing: "uscis-fee-i130" });
    expect(shown).toContain("Flat-fee quote");
    expect(shown).toContain("$4,175");
    expect(shown).toContain(`That quote equals about ${Math.round((3500 / rate) * 10) / 10} hours at $${rate} an hour, the average in New Jersey.`);
  });

  it("with a quote where law firms post their fees: where it stands among them, for the same filing", () => {
    for (const [filing, kind, court] of [["filing-fee-chapter-7", "ch7", 338], ["filing-fee-chapter-13", "ch13", 313]] as const) {
      const posted = postedFees(kind)!;
      const shown = panel("bankruptcy", "TX", { mode: "quote", quote: String(posted.middle), hours: "", filing });
      expect(shown).toContain(money(posted.middle + court));
      expect(shown).toContain(`Of the ${posted.firms} ${posted.name} we read, `);
      expect(shown).toContain(`Prices of ${posted.firms} firms in ${posted.states} states, not of Texas alone, read ${posted.read}. Firms that post prices may not be typical.`.replace(/\s/g, " "));
      expect(shown).not.toMatch(/equals about|Average lawyer rate/);
    }
  });

  it("counts the posted fees under, at and over a quote", () => {
    const posted = { ...postedFees("ch7")!, firms: 4, name: "posted fees", prices: [1000, 1500, 1500, 2000] };
    expect(amongPosted(1500, posted)).toBe("Of the 4 posted fees we read, 1 is lower, 2 are the same and 1 is higher.");
    expect(amongPosted(1800, posted)).toBe("Of the 4 posted fees we read, 3 are lower and 1 is higher.");
    expect(amongPosted(900, posted)).toBe("All 4 posted fees we read are higher.");
    expect(amongPosted(2500, posted)).toBe("All 4 posted fees we read are lower.");
  });

  it("adds no fee where there is no one amount, and says so", () => {
    const divorce = answerOf("divorce", "CA");
    expect(divorce.fee).toBeNull();
    expect(totalOf(divorce)).toBe(12 * getLawyerRate("CA")!);
    expect(panel("divorce", "CA")).toContain("Court filing fee, not in the total");
    const defense = answerOf("criminal-defense", "OH");
    expect(totalOf(defense)).toBe(12 * getLawyerRate("OH")!);
    const details = text(renderToStaticMarkup(createElement(AnswerDetails, { answer: defense })));
    expect(details).toContain("Not in the total: government fees, service of papers");
    expect(details).not.toContain("Source of the filing fee");
    expect(details).toContain(money(40 * getLawyerRate("OH")!));
  });

  it("names a trial as an extra of a flat DUI fee, not of hours", () => {
    const left = (more: Partial<Entries>) => text(renderToStaticMarkup(createElement(AnswerDetails, { answer: answerOf("dui", "OH", more) })));
    const words = "Not in the total: a fine, court costs, classes and license fees.";
    expect(left({ mode: "quote", quote: "3000" })).toContain(`${words} At some firms a trial costs extra.`);
    expect(left({})).toContain(words);
    expect(left({})).not.toContain("a trial costs extra");
  });

  it("names the fee's source by a link", () => {
    const html = renderToStaticMarkup(createElement(AnswerDetails, { answer: answerOf("bankruptcy", "TX") }));
    const { source } = costPair("bankruptcy", "TX").fees[0]!;
    expect(html).toContain(`href="${source.url.replace(/&/g, "&amp;")}"`);
    expect(text(html)).toContain(`Source of the filing fee: ${source.label}`);
  });
});

describe("what is typed in a box", () => {
  const cases: [string, "missing" | "invalid" | null][] = [
    ["", "missing"],
    ["  ", "missing"],
    ["0", "invalid"],
    ["-3", "invalid"],
    ["ten", "invalid"],
    ["1e3", "invalid"],
    ["99999999", "invalid"],
    ["5", null],
    ["2.5", null],
  ];
  it.each(cases)("hours, rate and quote read %j as %s", (value, reason) => {
    for (const [box, more] of [
      ["hours", { hours: value }],
      ["rate", { rate: value }],
      ["quote", { mode: "quote", quote: value }],
    ] as const) {
      expect(entryProblem(entries(more))).toEqual(reason && { box, reason });
      expect(buildAnswer(costPair("divorce", "TX"), entries(more)) === null).toBe(reason !== null);
    }
  });

  it("stops at 2,000 hours and $5,000 an hour", () => {
    expect(entryProblem(entries({ hours: "2,000", rate: "5000" }))).toBeNull();
    expect(entryProblem(entries({ hours: "2001" }))?.box).toBe("hours");
    expect(entryProblem(entries({ rate: "5001" }))?.box).toBe("rate");
  });
});

describe("the calculator as the server sends it", () => {
  afterEach(() => forgetKept());

  it("shows the example without a press: rate, 10 hours, fee and total, before the boxes", () => {
    const rate = getLawyerRate("TX")!;
    const html = calculator("immigration", "TX");
    const shown = text(html);
    expect(shown).toContain("Example, not your numbers: if the lawyer spends 10 hours");
    expect(shown).toContain(`Lawyer: 10 hours at $${rate}`);
    expect(shown).toContain(money(10 * rate + costPair("immigration", "TX").fees[0]!.amount));
    expect(html.indexOf("data-visit-answer")).toBeLessThan(html.indexOf('id="hours"'));
    expect(input(html, "hours")).toContain('value=""');
    expect(input(html, "hours")).toContain('inputMode="decimal"');
    expect(input(html, "rate")).toContain(`value="${rate}"`);
  });

  it("starts a bankruptcy from a flat fee: the middle of the posted ones, which follows the filing", () => {
    const shown = (filing: string) => {
      remember("cost||bankruptcy|TX|filing", filing);
      return calculator("bankruptcy", "TX");
    };
    const checked = (html: string, id: string) => /checked/.test(input(html, id));
    for (const [filing, kind, court] of [["", "ch7", 338], ["filing-fee-chapter-13", "ch13", 313]] as const) {
      const html = shown(filing);
      const posted = postedFees(kind)!;
      expect(text(html)).toContain(`Example, not your numbers: the middle of ${posted.firms} ${posted.name}`);
      expect(text(html)).toContain(money(posted.middle + court));
      expect(text(html)).toContain(`The middle half of these firms ask ${money(posted.low)} to ${money(posted.high)}.`);
      expect([checked(html, "mode-quote"), checked(html, "mode-hours")]).toEqual([true, false]);
      expect(input(html, "quote")).toContain('value=""');
      const chips = [...html.slice(html.indexOf('data-visit-field="quote"')).matchAll(/<button[^>]*>(\$[\d,]+)</g)].map((m) => m[1]);
      expect(chips).toEqual([posted.low, posted.middle, posted.high].map(money));
    }
  });

  it("starts a first DUI and an estate plan from a flat fee, the papers asked under the way of charging", () => {
    for (const [category, kind] of [["dui", "dui-first"], ["estate-planning", "will-package"]] as const) {
      const html = calculator(category, "OH");
      const posted = postedFees(kind)!;
      expect(input(html, "mode-quote"), category).toContain("checked");
      expect(text(html)).toContain(`Example, not your numbers: the middle of ${posted.firms} ${posted.name}`);
      expect(text(html)).toContain(`Lawyer: middle of ${posted.firms} posted flat fees ${money(posted.middle)}`);
      expect(html.includes("Which papers?"), category).toBe(category === "estate-planning");
    }
    const html = calculator("estate-planning", "OH");
    const places = ["How does the lawyer charge?", "Which papers?", 'id="filing-will-package"', 'id="filing-will"', 'id="filing-trust"', "How much is the flat fee?"].map((part) => html.indexOf(part));
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(places[0]).toBeGreaterThan(0);
    expect(input(html, "filing-will-package")).toContain("checked");
  });

  it("keeps the hours for every other matter, and for a bankruptcy whose hours were typed", () => {
    for (const [category, state] of [["divorce", "CO"], ["real-estate", "OH"], ["criminal-defense", "OH"], ["immigration", "NJ"]] as const) {
      const html = calculator(category, state);
      expect(input(html, "mode-hours"), category).toContain("checked");
      expect(text(html), category).toContain("if the lawyer spends 10 hours");
    }
    remember("cost||bankruptcy|TX|hours", "7");
    const typed = calculator("bankruptcy", "TX");
    expect(input(typed, "mode-hours")).toContain("checked");
    expect(text(typed)).toContain("Example, not your choice: bankruptcy in Texas, the middle of ");
  });

  it("asks which filing only where there is more than one", () => {
    expect(text(calculator("bankruptcy", "TX"))).toMatch(/Which filing\?\s+Chapter 7\s+Chapter 13\s/);
    expect(text(calculator("immigration", "NJ"))).toMatch(/Form I-130, on paper\s+Form I-485, on paper\s+Form N-400, on paper/);
    const withChildren = STATES.filter(({ code }) => costPair("divorce", code).fees.length > 1);
    expect(withChildren.length).toBeGreaterThan(0);
    for (const { code } of withChildren) expect(text(calculator("divorce", code)), code).toMatch(/Which filing\?\s+No minor children\s+With minor children/);
    for (const [category, state] of [["divorce", "CO"], ["divorce", "CA"], ["dui", "OH"]] as const) {
      expect(text(calculator(category, state))).not.toContain("Which filing?");
    }
  });

  it("fills the rate from the chosen state until the visitor types one", () => {
    remember("cost||divorce|CO|state", "TX");
    remember("cost||divorce|CO|pair", costPair("divorce", "TX"));
    const followed = calculator("divorce", "CO");
    expect(input(followed, "rate")).toContain(`value="${getLawyerRate("TX")}"`);
    expect(text(followed)).toContain("Example, not your choice: divorce in Colorado, if the lawyer spends 10 hours");
    remember("cost||divorce|CO|rate", "275");
    const own = calculator("divorce", "CO");
    expect(input(own, "rate")).toContain('value="275"');
    expect(text(own)).toContain("Your rate.");
  });

  it("keeps an answer that was asked for, and calls it the visitor's", () => {
    remember("cost||divorce|CO|answer", answerOf("divorce", "CO"));
    const shown = text(calculator("divorce", "CO"));
    expect(shown).toContain("Your numbers");
    expect(shown).not.toContain("Example");
  });

  it("does not bill a personal injury case by the hour", () => {
    const html = calculator("personal-injury", "AL");
    expect(text(html)).toContain("On this site a personal injury case is worked out from the settlement, not from hours.");
    expect(html).toContain('href="/settlement-estimator"');
    expect(html).not.toContain('id="hours"');
    expect(html).not.toContain("data-visit-answer");
  });

  it("shows no panel and no rate without a pair", () => {
    const html = renderToStaticMarkup(createElement(CostCalculator, {}));
    expect(html).not.toContain("data-visit-answer");
    expect(input(html, "rate")).toContain('value=""');
    expect(html).toContain("Show the cost");
  });

  it("the home page opens with California's divorce example", async () => {
    expect(text(await renderPage(HomePage))).toContain(money(10 * getLawyerRate("CA")!));
  });

  it("has no ad marker, and keeps the boxes and the button inside the ad-exclusion zone", () => {
    const html = calculator("divorce", "CA");
    for (const marker of ["adsbygoogle", "<ins"]) expect(html).not.toContain(marker);
    const zone = html.indexOf('data-ad-exclusion-zone="calculator-widget"');
    expect(zone).toBeGreaterThan(-1);
    expect(zone).toBeLessThan(html.indexOf('id="hours"'));
    expect(zone).toBeLessThan(html.indexOf("Show the cost"));
  });

  it("never carries another state's rate", () => {
    const html = text(calculator("divorce", "CA"));
    const others = STATES.map((s) => getLawyerRate(s.code)!).filter((r) => r !== getLawyerRate("CA"));
    expect(others.filter((r) => html.includes(`$${r} an hour`))).toEqual([]);
  });
});

describe("/api/costs", () => {
  const get = async (query: string) => {
    const response = await GET(new NextRequest(`http://localhost/api/costs${query}`));
    return { status: response.status, body: (await response.json()) as { data: unknown; error: string | null } };
  };

  it("answers with one pair", async () => {
    const { status, body } = await get("?category=bankruptcy&state=tx");
    expect(status).toBe(200);
    expect(body.data).toEqual(costPair("bankruptcy", "TX"));
  });

  it.each(["", "?category=divorce", "?state=TX", "?category=nope&state=TX", "?category=divorce&state=ZZ"])("refuses %j", async (query) => {
    const { status, body } = await get(query);
    expect(status).toBe(400);
    expect(body.data).toBeNull();
    expect(body.error).toBeTruthy();
  });
});

describe("the browser's copy of the rate credit", () => {
  it("is the rate file's", () => {
    expect(RATE_CREDIT).toEqual({ label: `${LAWYER_RATE_SOURCE.name}, ${LAWYER_RATE_SOURCE.updated}`, url: LAWYER_RATE_SOURCE.url });
  });
  it("comes with the example", () => {
    expect(exampleAnswer(costPair("divorce", "CO"))!.hours).toBe(10);
  });
});

describe("the consent box is never ticked by the calculator (source audit)", () => {
  const src = readFileSync(path.resolve(__dirname, "..", "src/components/calculator/cost-calculator.tsx"), "utf8");

  it("an answer comes only after termsGate.requireConsent(), or a later change once agreed", () => {
    expect(src).not.toMatch(/setTicked|writeStoredConsent|localStorage/);
    expect(src).toMatch(/if \(!termsGate\.requireConsent\(\)\) return;\s+armedRef\.current = true;/);
    expect(src).toMatch(/if \(armedRef\.current && termsGate\.agreed && /);
    expect(src.match(/runCalculate\(/g)).toHaveLength(2);
  });

  it("saves the matter and the state only, and sends calc_type only", () => {
    expect(src).toContain('PERSISTENCE_ALLOWED_FIELDS: readonly (keyof PersistedCostCalculatorFields)[] = ["category", "stateCode"];');
    expect(src.match(/persistence\.save\(\{[^}]*\}\)/g)).toEqual(["persistence.save({ category: choice.category, stateCode: choice.stateCode })"]);
    expect(src.match(/trackEvent\("calculator_complete",\s*\{[^}]*\}\)/g)).toEqual(['trackEvent("calculator_complete", { calc_type: effCategory })']);
  });
});
