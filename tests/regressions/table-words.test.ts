import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import CategoryHubPage from "@/app/category/[category]/page";
import { STATES } from "@/lib/constants/states";
import { firstDuiFines } from "@/lib/seo/hub-figures";
import { chapter13LawyerFee, leadFigures } from "@/lib/seo/pair-text";
import { stateTable } from "@/lib/seo/state-table";
import { TABLE_WORDS } from "@/lib/seo/table-words";
import { getDivorceFacts } from "@/lib/services/divorce-court-facts-service";
import { getFacts, matterFactGroups, type FactKey } from "@/lib/services/official-facts-service";
import { SMALL_ESTATES, smallEstateSpread } from "@/lib/services/small-estate-service";

const numbers = (text: string): number[] => (text.match(/\d[\d,]*(?:\.\d+)?|\.\d+/g) ?? []).map((n) => Number(n.replace(/,/g, "")));
const SPELLED = ["zero", "one", "two|second", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const spelled = (text: string): number[] => SPELLED.flatMap((word, n) => (new RegExp(`\\b(?:${word})\\b`, "i").test(text) ? [n] : []));
const text = (html: string) =>
  html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

/** The lines that join two entries. */
const SECOND_ENTRY: Readonly<Record<string, FactKey>> = {
  "OK/criminal-defense/public-defender-fee": "criminal-defense/appointed-counsel-repayment",
  "PA/dui/first-offense-penalty": "dui/first-offense-fine",
};

describe("the short words of a table of states", () => {
  it("name no number that their own entry does not hold", () => {
    const strange: string[] = [];
    let checked = 0;
    for (const [id, words] of Object.entries(TABLE_WORDS)) {
      const state = id.slice(0, 2);
      const key = id.slice(3) as FactKey;
      const facts = [...getFacts(state, key), ...(SECOND_ENTRY[id] ? getFacts(state, SECOND_ENTRY[id]) : [])];
      const entry = JSON.stringify(facts.map(({ amount, summary, exceptions, upcoming }) => [amount, summary, exceptions, upcoming]));
      const held = new Set([...numbers(entry), ...spelled(entry)]);
      if (key === "divorce/filing-fee") numbers(JSON.stringify(getDivorceFacts(state).filingFee)).forEach((n) => held.add(n));
      for (const n of numbers(words)) {
        checked += 1;
        if (!held.has(n)) strange.push(`${id}: ${n}`);
      }
    }
    expect(checked).toBeGreaterThan(300);
    expect(strange).toEqual([]);
  });

  it("start a first-offense penalty with the plain fine, which the page's range of fines is read from", () => {
    const cells = stateTable("dui")!.rows.map(({ name, cells: [penalty] }) => [name, penalty] as const).filter(([, penalty]) => penalty);
    expect(cells).toHaveLength(48);
    expect(cells.filter(([, penalty]) => !/^(?:Up to )?\$\d/.test(penalty!))).toEqual([]);
    expect(firstDuiFines()).toEqual({ read: 48, low: 300, middle: 1000, high: 25000, atMiddle: 20 });
  });

  it("say which event each license suspension follows", () => {
    const cells = stateTable("dui")!.rows.flatMap(({ name, cells: [, license] }) => (license ? [[name, license] as const] : []));
    expect(cells).toHaveLength(47);
    expect(cells.filter(([, license]) => !/\b(?:test|refusal|conviction)\b/.test(license))).toEqual([]);
  });

  it("give a deadline with the day it counts from", () => {
    const deadlines = STATES.flatMap(({ code }) =>
      getFacts(code, "dui/license-suspension").flatMap(({ summary, exceptions }) =>
        [summary, ...exceptions].flatMap((said) => said.split(/(?<=[.;])\s/)).filter((said) => /\b\d+ (?:\w+ )?days?\b/.test(said) && /hearing|contest|review/i.test(said)).map((said) => [code, said] as const),
      ),
    );
    expect(deadlines.length).toBeGreaterThan(15);
    const open = deadlines.filter(([, said]) => !/days? (?:of|from|after|following)\b|within those \d+ days|while that permit lasts/.test(said));
    expect(open.map(([code]) => code)).toEqual(["CO"]);
  });

  it("count a small estate's wait from the death", () => {
    const waits = SMALL_ESTATES.flatMap(({ state, wait }) => {
      const [fact] = getFacts(state, "estate-planning/small-estate-limit");
      return wait && fact?.summary.includes(`${wait} days`) ? [[state, fact.summary] as const] : [];
    });
    expect(waits.length).toBeGreaterThan(15);
    expect(waits.filter(([, said]) => !/\b(?:death|died|dies)\b/.test(said))).toEqual([]);
  });

  it("carry into a state page's first lines, where a bare amount would mislead just as much", () => {
    expect(leadFigures("TX", "estate-planning").join(" ")).toContain("$75,000 (only without a will)");
    expect(leadFigures("MD", "real-estate").join(" ")).toContain("0.5% state, plus any local tax");
  });

  it("say on the page what holds for all of its lines", async () => {
    const dui = text(await renderPage(CategoryHubPage, { category: "dui" }));
    expect(dui).toContain("a first DUI on alcohol, with no injury and no child in the car; 0.15+ stands for an alcohol reading of 0.15 or more");
    expect(dui).toContain("commercial driving stops for at least 1 year, even if it happened in a personal car ( 49 CFR 383.51, Table 1 , read January 2, 2027)");
    expect(dui).toContain("test means a failed alcohol test, refusal a test not taken, and conviction what follows a conviction");
    const bankruptcy = text(await renderPage(CategoryHubPage, { category: "bankruptcy" }));
    expect(bankruptcy).toContain("home equity gained in the 1,215 days before filing at $214,000");
    expect(bankruptcy).toContain("bought before those days, does not count ( 11 U.S.C. 522(p) ; notice of adjusted amounts, February 4, 2025 , read January 2, 2027)");
    const criminal = text(await renderPage(CategoryHubPage, { category: "criminal-defense" }));
    expect(criminal).toContain("The law for a particular crime, such as DUI, can set a higher or lower one.");
    const estate = text(await renderPage(CategoryHubPage, { category: "estate-planning" }));
    expect(estate).toContain("The limits are the latest ones; for an earlier death a lower one can apply.");
  });
});

describe("a state's DUI page", () => {
  it.each([["ohio", 1], ["alabama", 1], ["florida", 0]])("explains an ignition interlock once where it names one: %s", async (state, times) => {
    const shown = text(await renderPage(StateCategoryPage, { state, slug: "dui-cost" }));
    expect(shown.split("An ignition interlock is a breath tester wired to the car.").length - 1).toBe(times);
    expect(shown).toContain("an ignition interlock (a breath tester wired to the car)");
  });
});

describe("a divorce line", () => {
  const fee = (name: string) => stateTable("divorce")!.rows.find((row) => row.name === name)!.cells[0];

  it("names the joint fee where there is one, and the county where only one was read", () => {
    expect(fee("California")).toContain("$870 filing together");
    expect(fee("Arizona")).toContain("$216.50 to $416.50 filing together ($216.50 to $516.50 with minor children)");
    expect(fee("Tennessee")).toMatch(/\(Hamilton County\)$/);
    const alone = STATES.filter(({ code }) => getDivorceFacts(code).filingFee.status !== "not-verified" && "places" in getDivorceFacts(code).filingFee);
    expect(alone.length).toBeGreaterThan(5);
  });
});

describe("a Chapter 13 fee with steps", () => {
  it("is shown from the lowest to the highest", () => {
    expect(chapter13LawyerFee("MI")).toBe("$3,400 to $4,675");
    expect(chapter13LawyerFee("VT")).toBe("$3,100 to $5,375");
    expect(chapter13LawyerFee("OH")).toBe("$4,000 to $4,500");
  });
});

describe("a page that holds only the home exemption", () => {
  const keep = (code: string) => matterFactGroups(code, "X", "bankruptcy").find(({ id }) => id === "keep")!;

  it("says so in its heading and under the figure", async () => {
    expect(keep("TX").heading).toBe("The home equity a person filing in X can keep");
    expect(keep("CA").heading).toBe("What a person filing in X can keep");
    const only = STATES.filter(({ code }) => keep(code)?.facts.every((fact) => fact.id === "homestead-exemption"));
    expect(only.length).toBeGreaterThan(15);
    const line = "We have no figure here for a car or other property in";
    expect(text(await renderPage(StateCategoryPage, { state: "texas", slug: "bankruptcy-cost" }))).toContain(`${line} Texas.`);
    expect(text(await renderPage(StateCategoryPage, { state: "california", slug: "bankruptcy-cost" }))).not.toContain(line);
  });
});

describe("the small estate page", () => {
  it("names the states where only a home that goes through probate closes the route, those that do not say, and those with a lower limit for an earlier death", () => {
    const { house, lowerBefore } = smallEstateSpread();
    expect(house.ownedAlone).toEqual(["Alaska", "Connecticut", "Delaware", "Iowa", "Massachusetts", "New York", "West Virginia"]);
    expect(house.notSaid).toEqual(["the District of Columbia", "Michigan", "Nevada", "New Mexico", "Rhode Island", "Utah"]);
    expect(lowerBefore).toEqual(["California", "Indiana", "Pennsylvania", "Wyoming"]);
  });

  it("and the Texas estate page give the same condition for the home", () => {
    const [texas] = getFacts("TX", "estate-planning/small-estate-limit");
    expect(texas!.exceptions.join(" ")).toContain("only the home can pass this way, to a surviving spouse or minor child");
  });
});
