import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { renderPage } from "./helpers/render";
import DivorceCostByStatePage, { generateMetadata as divorceMetadata } from "@/app/divorce-cost-by-state/page";
import StateHubPage from "@/app/[state]/page";
import StateCategoryPage, { generateMetadata as pairMetadata } from "@/app/[state]/[slug]/page";
import { DivorceFactCell } from "@/components/seo/divorce-fact-cell";
import { STATES } from "@/lib/constants/states";
import facts from "@/data/divorce-court-facts.json";
import { getFamilyDate, formatDate } from "@/lib/content-dates";
import dateEvidence from "../../docs/verification/content-dates.json";
import { divorceFactCounts } from "@/lib/services/divorce-court-facts-service";
import { filingFees, getFacts } from "@/lib/services/official-facts-service";
import { GET as getCsv } from "@/app/divorce-cost-by-state/data.csv/route";
import { divorceDownloadRows } from "@/lib/seo/divorce-download";
import sitemap from "@/app/sitemap";

type Value = number | [number, number];
type Raw = {
  status: string;
  reason?: string;
  summary?: string;
  text?: string;
  sources?: Array<{ citation: string; url: string }>;
  checkedOn?: string;
  amount?: Value;
  withChildren?: Value;
  joint?: Value;
  jointWithChildren?: Value;
  short?: string;
  note?: string;
  places?: Array<{ name: string; amount: Value; withChildren?: number; joint?: number; note?: string; url: string }>;
  sums?: Array<{ total: number; parts: number[] }>;
  from?: string;
};
const DATA = facts as unknown as Record<string, { filingFee: Raw; residency: Raw }>;
const KINDS = ["filingFee", "residency"] as const;
const READ_DAYS = ["2026-11-22", "2026-12-23", "2026-12-27", "2027-01-01"];
const PAGE_DATE = "2027-01-02";
type Quote = { state: string; fact: string; url: string; quote: string; checkedOn: string };
// A fact read again has its quotes in the later record; the earlier record stays as it was.
const RECORD = ["2026-12-23", "2027-01-01"]
  .flatMap((day) => JSON.parse(readFileSync(join(process.cwd(), `docs/verification/divorce-court-facts-${day}.json`), "utf8")) as Quote[])
  .filter((r) => DATA[r.state]![r.fact as "filingFee" | "residency"].checkedOn === r.checkedOn);
const FEE_EXTRAS = ["amount", "withChildren", "joint", "jointWithChildren", "short", "note", "places", "sums", "from"];
const NO_AMOUNT = ["AK", "AL", "KY", "NC", "RI", "VT"];
const BY_COUNTY = ["AZ", "CA", "FL", "GA", "IL", "IN", "KS", "LA", "MN", "MO", "MS", "NV", "OH", "OK", "PA", "TN", "TX", "VA", "WA", "WI"];

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
const plain = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

// Official state hosts outside .gov/.us: Kansas and Maine legislatures, the South Carolina judicial branch, the Tennessee Secretary of State's acts server.
// Added 2027-01-01, each the court's or the clerk's own site (or the file host it links to): Arkansas and New Jersey state hosts and county clerks and courts.
const OFFICIAL_EXTRA = new Set([
  "media.ark.org",
  "dspace.njstatelib.org",
  "repo.njstatelib.org",
  "gwinnettcourts.com",
  "dksuperiorclerk.com",
  "www.cookcountyclerkofcourt.org",
  "www.lakecountycircuitclerk.org",
  "www.circuitclerkofwillcounty.com",
  "www.ebrclerk.com",
  "www.orleanscivilclerk.com",
  "www.sttammanyclerk.org",
  "www.lpclerk.com",
  "www.stlcountycourts.com",
  "www.16thcircuit.org",
  "greenecounty31.squarespace.com",
  "www.lyon-county.org",
  "cms2.revize.com",
  "drj.fccourts.org",
  "clerkweb.summitoh.net",
  "www.myorangeclerk.com",
  "www.mypalmbeachclerk.com",
  "www.leeclerk.org",
  "forms.dc18.org",
  "www.rankincounty.org",
  "courtclerk.tulsacounty.org",
  "www.canadiancounty.org",
  "courtclerk.paynecounty.org",
  "mccurtain.okcounties.org",
  "www.hcdistrictclerk.com",
  "www.ksrevisor.org",
  "www.mainelegislature.org",
  "www.sccourts.org",
  "publications.tnsosfiles.com",
]);
const isOfficialHost = (url: string): boolean => {
  const u = new URL(url);
  return u.protocol === "https:" && (/\.(gov|us)$/.test(u.hostname) || OFFICIAL_EXTRA.has(u.hostname));
};
const quoteSupports = (text: string, ...quotes: string[]): boolean =>
  text.split(" ... ").every((part) => quotes.some((quote) => norm(quote).includes(norm(part))));

const UNITS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const numbersIn = (value: string): Set<number> => {
  const found = new Set<number>();
  for (const m of value.matchAll(/\d[\d,]*(?:\.\d+)?|\.\d+/g)) found.add(Number(m[0].replace(/,/g, "")));
  let run = 0;
  for (const word of value.toLowerCase().split(/[^a-z]+/)) {
    if (word === "hundred" && run > 0) run *= 100;
    else if (word in UNITS) run += UNITS[word]!;
    else {
      if (run > 0) found.add(run);
      run = 0;
    }
  }
  if (run > 0) found.add(run);
  return found;
};
// A declared sum counts as read only when every one of its parts is in the quoted text.
const unsupportedNumbers = (summary: string, text: string, sums: Raw["sums"] = []): number[] => {
  const inText = numbersIn(text);
  for (const { total, parts } of sums) if (parts.every((part) => inText.has(part))) inText.add(total);
  return [...numbersIn(summary)].filter((n) => n !== 1 && !inText.has(n));
};
const ends = (value: Value): number[] => (typeof value === "number" ? [value] : value);

const ADVICE = /\b(you should|you need to|we recommend|recommended|best|ought to|suitable|right for you)\b/i;
const published = (f: Raw) => f.status !== "not-verified";

describe("divorce court facts: data", () => {
  it("has one row per jurisdiction, keyed by state code", () => {
    expect(Object.keys(DATA).sort()).toEqual(STATES.map((s) => s.code).sort());
  });

  it("every published fact has a summary, a verbatim text, cited official https sources and the day it was read", () => {
    let n = 0;
    for (const [code, row] of Object.entries(DATA)) {
      for (const kind of KINDS) {
        const f = row[kind];
        expect(["verified", "set-locally", "not-verified"]).toContain(f.status);
        if (!published(f)) {
          expect(Object.keys(f).sort(), `${code} ${kind}`).toEqual(kind === "filingFee" ? ["reason", "status"] : ["status"]);
          continue;
        }
        n++;
        const keys = Object.keys(f).filter((key) => !(kind === "filingFee" && FEE_EXTRAS.includes(key)));
        expect(keys.sort(), `${code} ${kind}`).toEqual(["checkedOn", "sources", "status", "summary", "text"]);
        expect(f.text!.length, `${code} ${kind}`).toBeGreaterThan(5);
        expect(f.summary!, `${code} ${kind}`).toMatch(/^[A-Z$\d]/);
        expect(f.summary!.length, `${code} ${kind}`).toBeLessThanOrEqual(100);
        expect(f.sources!.length, `${code} ${kind}`).toBeGreaterThan(0);
        for (const s of f.sources!) {
          expect(s.citation.length, `${code} ${kind}`).toBeGreaterThan(5);
          expect(isOfficialHost(s.url), `${code} ${kind} ${s.url}`).toBe(true);
        }
        expect(READ_DAYS, `${code} ${kind}`).toContain(f.checkedOn);
        if (kind === "residency") expect(f.status).toBe("verified");
      }
    }
    expect(n).toBeGreaterThan(70);
    expect(Object.values(DATA).some((r) => r.filingFee.status === "set-locally")).toBe(true);
  });

  it("positive controls: a non-official host or an http source is rejected", () => {
    expect(isOfficialHost("https://www.example.com/divorce")).toBe(false);
    expect(isOfficialHost("https://divorcehelp.org/fees")).toBe(false);
    expect(isOfficialHost("http://www.azleg.gov/ars/25/00312.htm")).toBe(false);
    expect(isOfficialHost("https://www.azleg.gov/ars/25/00312.htm")).toBe(true);
  });

  it("the new text carries no advice vocabulary", () => {
    for (const [code, row] of Object.entries(DATA)) {
      for (const kind of KINDS) {
        const f = row[kind];
        if (published(f)) {
          const all = `${f.summary} ${f.text} ${f.sources!.map((s) => s.citation).join(" ")}`;
          expect(all, `${code} ${kind}`).not.toMatch(ADVICE);
        }
      }
    }
    expect("you should file in the best county").toMatch(ADVICE);
  });
});

describe("divorce court facts: the summary states nothing the quote does not", () => {
  const facts = Object.entries(DATA).flatMap(([code, row]) =>
    KINDS.filter((k) => published(row[k])).map((k) => [code, k, row[k]] as const),
  );

  it.each(facts)("%s %s: every number in the summary is in the quoted text", (_code, _kind, f) => {
    expect(unsupportedNumbers(f.summary!, f.text!, f.sums)).toEqual([]);
    const amounts = (f.note ?? "").match(/\$[\d,.]*\d/g) ?? [];
    expect(unsupportedNumbers(amounts.join(" "), f.text!, f.sums)).toEqual([]);
    const joint = (f.jointWithChildren === undefined ? [] : ends(f.jointWithChildren)).join(" and ");
    expect(unsupportedNumbers(`${f.short ?? ""} ${joint}`, f.text!, f.sums)).toEqual([]);
  });

  it("every fee summary carries an amount", () => {
    for (const [code, kind, f] of facts) if (kind === "filingFee") expect(f.summary, code).toMatch(/\$\d/);
  });

  it("positive controls: a changed amount, a dropped word-number and a wrong period are caught", () => {
    expect(unsupportedNumbers("$170", "one hundred sixty dollars")).toEqual([170]);
    expect(unsupportedNumbers("$160", "one hundred sixty dollars ($160.00)")).toEqual([]);
    expect(unsupportedNumbers("One spouse: 60 days", "maintained for ninety days before filing")).toEqual([60]);
    expect(unsupportedNumbers("One spouse: 90 days", "maintained for ninety days before filing")).toEqual([]);
  });
});

describe("divorce court facts: a quote keeps the charges and alternatives its source attaches", () => {
  const has = (code: string, kind: (typeof KINDS)[number], ...needles: Array<string | RegExp>) => {
    const f = DATA[code]![kind];
    expect(published(f), `${code} ${kind}`).toBe(true);
    for (const n of needles) {
      if (typeof n === "string") expect(f.text, `${code} ${kind}`).toContain(n);
      else expect(f.text, `${code} ${kind}`).toMatch(n);
    }
  };

  it.each([
    ["DE", ["$10 Court Security Fee", "{Cost Per Matter} 90.00"]],
    ["FL", ["$408", "$409", "does not include summons"]],
    ["HI", ["$ 265.00", "minor children"]],
    ["KS", ["not to exceed $22", "not be more than $4"]],
    ["MA", ["$15 surcharge", "summons is an additional $5"]],
    ["ME", ["$5 for the packet and summons"]],
    ["MI", ["$25", "$80", "$40"]],
    ["MN", ["law library fee", "filing fee of $50"]],
    ["OK", ["Summons: $10.00", "Divorce - Pro Se: $252.14"]],
    ["TN", ["$114.50", "litigation taxes"]],
    ["TX", ["$ 365.00", "$401.00"]],
    ["WA", ["$364.00"]],
    ["WV", ["$25 Parent Education Fee", "$30"]],
  ] as const)("%s filing fee names the added charges", (code, needles) => {
    has(code, "filingFee", ...needles);
  });

  it.each([
    ["AZ", [/stationed in this state/]],
    ["CA", ["Same-sex couples", "Domestic partners"]],
    ["CO", ["182 days"]],
    ["CT", ["returned to this state", "arose after either party moved"]],
    ["DE", ["stationed in this State", "same-gender marriages"]],
    ["IA", [/^Except where the respondent is a resident/]],
    ["IL", ["stationed in Illinois", "before the final judgement"]],
    ["KS", ["Military residence"]],
    ["KY", [/^one \(1\) of the parties/]],
    ["ME", ["The defendant is a resident of this State"]],
    ["MI", ["1 year immediately preceding", "10 days immediately preceding"]],
    ["MN", ["stationed in this state"]],
    ["MT", ["stationed in this state"]],
    ["NM", ["domicile"]],
    ["NY", ["two years", "both parties are residents thereof at the time"]],
    ["SC", ["only three months"]],
    ["WA", ["is married or in a domestic partnership to a party"]],
    ["WV", ["were married in West Virginia"]],
    ["WY", ["the marriage was solemnized in this state"]],
  ] as const)("%s residency names the alternatives", (code, needles) => {
    has(code, "residency", ...needles);
  });

  it.each([
    ["DE", "filingFee", ["$10 court security fee", "$90 for each added matter"]],
    ["FL", "filingFee", ["summons", "serving your spouse cost extra"]],
    ["IN", "filingFee", ["Service by the sheriff is extra"]],
    ["KS", "filingFee", ["Johnson County may add a law library fee of up to $4"]],
    ["MI", "filingFee", ["required $25 e-filing fee", "custody or parenting time", "$40 instead of $80"]],
    ["MN", "filingFee", ["the same with or without minor children"]],
    ["OK", "filingFee", ["summons and service of it cost extra"]],
    ["WA", "filingFee", ["Other counties can add different local surcharges"]],
    ["CA", "residency", ["3 months in the county", "separate rules for some couples"]],
    ["CO", "residency", ["children: 182 days"]],
    ["MA", "residency", ["Filing spouse: 1 year", "the couple lived there and the reason for divorce arose there"]],
    ["NE", "residency", ["married there under 1 year ago and living there ever since"]],
    ["NY", "residency", ["1 year with a listed tie", "both live in New York and the cause arose there"]],
    ["TN", "residency", ["Filing spouse resident when the acts occurred", "for acts out of state, 6 months for one spouse"]],
  ] as const)("%s %s: the short summary keeps the conditions and added charges", (code, kind, phrases) => {
    for (const phrase of phrases) expect(`${DATA[code]![kind].summary} ${DATA[code]![kind].note ?? ""}`, `${code} ${kind}`).toContain(phrase);
  });

  it("a rule whose official text could not be read in full is not published", () => {
    expect(DATA.IN!.residency.status).toBe("not-verified");
    expect(DATA.AK!.residency.summary).toMatch(/^Military members/);
    for (const code of NO_AMOUNT) expect(DATA[code]!.filingFee.status, code).toBe("not-verified");
  });

  it("a state whose amount depends on the county shows a range with the counties it comes from", () => {
    expect(Object.keys(DATA).filter((code) => DATA[code]!.filingFee.status === "set-locally").sort()).toEqual(BY_COUNTY);
  });
});

describe("divorce court facts: every state has an amount, a range or a stated reason", () => {
  const rows = Object.entries(DATA).map(([code, row]) => [code, row.filingFee] as const);

  it.each(rows)("%s", (code, f) => {
    if (!published(f)) {
      expect(NO_AMOUNT).toContain(code);
      expect(f.reason).toMatch(/divorce filing fee is not listed here\. .+ sets? it.*clerk.* can tell you the amount\.$/);
      expect(f.reason).not.toMatch(/\byet\b|\d/);
      return;
    }
    expect(f.amount).toBeDefined();
    if (f.status === "verified") {
      expect(typeof f.amount).toBe("number");
      expect(f.places).toBeUndefined();
      expect(ends(f.amount!)[0]).toBeGreaterThan(0);
      return;
    }
    expect(f.places!.length).toBeGreaterThan(0);
    for (const key of ["amount", "withChildren", "joint"] as const) {
      if (f[key] === undefined) continue;
      const read = f.places!.flatMap((place) => (place[key] === undefined ? [] : ends(place[key]!)));
      // California's $870 holds "in most counties", which the county list does not repeat.
      if (read.length === 0) continue;
      expect([Math.min(...read), Math.max(...read)], key).toEqual([ends(f[key]!)[0], ends(f[key]!).at(-1)]);
    }
    for (const place of f.places!) {
      expect(f.sources!.map((s) => s.url), place.name).toContain(place.url);
      const amounts = [place.amount, place.withChildren, place.joint].flatMap((v) => (v === undefined ? [] : ends(v)));
      expect(unsupportedNumbers(amounts.join(" and "), f.text!, f.sums), place.name).toEqual([]);
    }
  });

  it("sums equal their parts", () => {
    const sums = rows.flatMap(([code, f]) => (f.sums ?? []).map((sum) => [code, sum] as const));
    expect(sums.length).toBeGreaterThan(10);
    for (const [code, { total, parts }] of sums) {
      expect(parts.reduce((a, b) => a + Math.round(b * 100), 0), `${code} ${total}`).toBe(Math.round(total * 100));
    }
  });

  it("positive control: a sum with an unread part supports nothing", () => {
    expect(unsupportedNumbers("$175", "$165 and $10", [{ total: 175, parts: [165, 10] }])).toEqual([]);
    expect(unsupportedNumbers("$175", "$165", [{ total: 175, parts: [165, 10] }])).toEqual([175]);
  });
});

const decoded = (html: string) => plain(html).replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

const section = (raw: string, id: string): string => {
  const start = raw.indexOf(`id="${id}"`);
  return start < 0 ? "" : raw.slice(start, raw.indexOf("</section>", start));
};
const leadOf = (raw: string): string => decoded(raw.replace(/<!-- -->/g, "").match(/<\/h1>\s*<p[^>]*>([\s\S]*?)<\/p>/)![1]!);

describe("/<state>/divorce-cost: the first lines", () => {
  it.each(STATES.map((s) => [s.name, s.slug, s.code] as const))("%s starts with the fee or who sets it, then the hourly rate", async (_n, slug, code) => {
    const raw = await renderPage(StateCategoryPage, { state: slug, slug: "divorce-cost" } as never);
    const lead = leadOf(raw);
    const fee = DATA[code]!.filingFee;
    const first = published(fee) ? `Court filing fee: ${fee.summary}.` : fee.reason!;
    expect(lead.startsWith(first), lead).toBe(true);
    if (published(fee)) expect(fee.summary).toContain(`$${ends(fee.amount!)[0]!.toFixed(ends(fee.amount!)[0]! % 1 ? 2 : 0)}`);
    // K51: the answer and the rate, nothing else; conditions and the waiting period stand further down.
    expect(lead.slice(first.length).trim()).toMatch(/^Lawyers in .+ charge \$[\d,]+ an hour on average \(.*\)\s?\.$/);
    if (published(fee) && fee.note) {
      expect(lead).not.toContain(fee.note);
      expect(decoded(section(raw, "court-fees"))).toContain(fee.note);
    }
    const waiting = getFacts(code, "divorce/waiting-period")[0];
    if (waiting) {
      expect(waiting.lead, code).toMatch(/^[A-Z].+\.$/);
      expect(unsupportedNumbers(waiting.lead!, `${waiting.summary} ${waiting.exceptions.join(" ")} ${waiting.amount ?? ""}`), code).toEqual([]);
      expect(decoded(raw)).toContain(waiting.summary);
    }
    expect(lead).not.toMatch(/\byet\b|not read|\bDivorce (waiting|separation) period:|Six-month minimum:/);
  });

  it("tells a reader in a county that is not listed who has the amount", async () => {
    const covered = ["CA", "KS"];
    for (const state of STATES) {
      const html = decoded((await renderPage(StateCategoryPage, { state: state.slug, slug: "divorce-cost" } as never)).replace(/<!-- -->/g, ""));
      const unit = state.code === "LA" ? "parish" : state.code === "VA" ? "county or city" : "county";
      const line = `For a ${unit} not in the table, the court clerk there can tell you the amount.`;
      expect(html.includes(line), state.code).toBe(BY_COUNTY.includes(state.code) && !covered.includes(state.code));
    }
  });

  it("puts the counties in a small table only where the fee differs by county", async () => {
    for (const state of STATES) {
      const raw = await renderPage(StateCategoryPage, { state: state.slug, slug: "divorce-cost" } as never);
      // The server render splits a caption built from text and a value with an empty comment.
      const unit = state.code === "LA" ? "parish" : "county";
      const table = raw.replace(/<!-- -->/g, "").match(new RegExp(`<table[^>]*><caption[^>]*>Filing fee by ${unit}</caption>[\\s\\S]*?</table>`))?.[0];
      expect(Boolean(table), state.code).toBe(BY_COUNTY.includes(state.code));
      if (!table) continue;
      expect(table).not.toMatch(/min-w-|whitespace-nowrap/);
      for (const place of DATA[state.code]!.filingFee.places!) expect(decoded(table), state.code).toContain(place.name);
    }
  });
});

describe("the calculator adds a divorce fee only where the state has one amount", () => {
  it("one fee, two with and without minor children, or none", () => {
    for (const { code } of STATES) {
      const fee = DATA[code]!.filingFee;
      const added = filingFees(code, "divorce").map((f) => f.amount);
      if (fee.status !== "verified") expect(added, code).toEqual([]);
      else expect(added, code).toEqual([fee.amount, fee.withChildren].filter((v) => v !== undefined));
    }
    expect(filingFees("HI", "divorce").map((f) => [f.id, f.amount])).toEqual([["filing-fee", 215], ["filing-fee-children", 265]]);
  });
});

describe("/divorce-cost-by-state: the count sentence, the download and the citation", () => {
  it("counts the places with one amount and names the lowest and highest from the data", async () => {
    const single = Object.entries(DATA)
      .flatMap(([code, row]) => (row.filingFee.status === "verified" ? [[code, row.filingFee.amount as number] as const] : []))
      .sort((a, b) => a[1] - b[1]);
    const html = decoded(await renderPage(DivorceCostByStatePage));
    expect(html).toContain(`${single.length} of 51 places have one court filing fee for the whole state, from $${single[0]![1]} (`);
    expect(html).toContain(`to $${single.at(-1)![1]} (`);
    expect(html).toContain(
      `For ${BY_COUNTY.length} it is listed county by county, with amounts for one spouse filing up to $500 (Louisiana), and for ${NO_AMOUNT.length} no amount is listed.`,
    );
  });

  it("links a CSV of all 51 places made from the same data, and gives a citation to copy", async () => {
    const page = await renderPage(DivorceCostByStatePage);
    expect(page).toContain('href="/divorce-cost-by-state/data.csv"');
    expect(decoded(page)).toContain("Download this table (CSV)");
    expect(decoded(page)).toContain(`Cite this page: LegalCostCalc, "Divorce cost by state: court fees and rules", last updated ${formatDate(PAGE_DATE, "day")}, https://legalcostcalc.co/divorce-cost-by-state`);
    expect(decoded(page)).toContain("Copy citation");
    const res = await getCsv();
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    const csv = await res.text();
    const lines = csv.trimEnd().split("\n");
    expect(lines).toHaveLength(52);
    expect(lines[0]).toBe("state,counties,filing_fee,with_minor_children,filing_together,filing_together_with_minor_children,condition,waiting_period,fee_source_url,fee_date_read,waiting_source_url,waiting_date_read");
    const rows = divorceDownloadRows();
    for (const state of STATES) {
      const row = rows.find((r) => r.state === state.name)!;
      const fee = DATA[state.code]!.filingFee;
      expect(row.filing_fee, state.code).toBe(published(fee) ? ends(fee.amount!).map((n) => `$${n % 1 ? n.toFixed(2) : n}`).join(" to ") : "");
      expect(row.condition, state.code).toContain(published(fee) ? fee.summary! : fee.reason!);
      if (published(fee)) expect(row.fee_source_url).toBe(fee.sources!.map((s) => s.url).join(" | "));
    }
  });

  it("is not in the sitemap", () => {
    expect(sitemap().map((entry) => entry.url).filter((url) => url.endsWith(".csv"))).toEqual([]);
  });
});

describe("divorce court facts: repository record", () => {
  it("holds one record per source of every published fact, and the quotes support the published text", () => {
    const publishedFacts = Object.entries(DATA).flatMap(([code, row]) =>
      KINDS.filter((k) => published(row[k])).map((k) => [code, k, row[k]] as const),
    );
    expect(RECORD.length).toBe(publishedFacts.reduce((n, [, , f]) => n + f.sources!.length, 0));
    for (const [code, kind, f] of publishedFacts) {
      const recs = RECORD.filter((r) => r.state === code && r.fact === kind);
      expect(recs.map((r) => r.url).sort(), `${code} ${kind}`).toEqual(f.sources!.map((s) => s.url).sort());
      for (const r of recs) {
        expect(r.checkedOn, `${code} ${kind}`).toBe(f.checkedOn);
        expect(r.quote.length, `${code} ${kind} ${r.url}`).toBeGreaterThan(5);
      }
      expect(quoteSupports(f.text!, ...recs.map((r) => r.quote)), `${code} ${kind}`).toBe(true);
    }
  });

  it("positive control: a changed amount or an invented sentence is not supported by the quote", () => {
    const r = RECORD.find((x) => x.state === "CO" && x.fact === "filingFee")!;
    expect(quoteSupports(DATA.CO!.filingFee.text!, r.quote)).toBe(true);
    expect(quoteSupports(DATA.CO!.filingFee.text!.replace("$260", "$270"), r.quote)).toBe(false);
    expect(quoteSupports("There is no county requirement.", r.quote)).toBe(false);
  });
});

describe("divorce court facts: cell", () => {
  it("a cell without a figure shows no digit and no dollar sign", () => {
    const html = renderToStaticMarkup(createElement(DivorceFactCell, { fact: { status: "not-verified" } }));
    expect(plain(html)).toBe("No official figure here yet");
    expect(plain(html)).not.toMatch(/[\d$]/);
  });

  it("a published cell shows the summary, the quoted text, every source link and the check date", () => {
    for (const f of [DATA.CO!.filingFee, DATA.FL!.filingFee] as Array<Required<Raw> & { status: "verified" }>) {
      const html = renderToStaticMarkup(createElement(DivorceFactCell, { fact: f }));
      expect(html.indexOf(esc(f.summary))).toBeGreaterThan(-1);
      expect(html.indexOf(esc(f.summary))).toBeLessThan(html.indexOf(`“${esc(f.text)}”`));
      for (const s of f.sources) expect(html).toContain(`href="${esc(s.url)}"`);
      expect(html).toContain(`Checked ${formatDate(f.checkedOn, "day")}`);
    }
  });

  it("a long quote opens from a keyboard-reachable control, a short one is printed as it is", () => {
    const long = renderToStaticMarkup(createElement(DivorceFactCell, { fact: DATA.VA!.residency as never }));
    expect(long).toMatch(/<details[^>]*><summary[^>]*>Read the quoted text<svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg><\/summary>/);
    expect(long.match(/<summary[^>]*class="([^"]*)"/)?.[1]).toContain("min-h-11");
    expect(renderToStaticMarkup(createElement(DivorceFactCell, { fact: DATA.CO!.filingFee as never }))).not.toContain("<details");
  });
});

describe("/divorce-cost-by-state: table cells equal the data", () => {
  it("every state row shows each fact with its links and day, and says so where none was read", async () => {
    const rows = (await renderPage(DivorceCostByStatePage)).split("<tr").slice(2);
    expect(rows).toHaveLength(STATES.length);
    for (const state of STATES) {
      const row = rows.find((r) => r.includes(`>${esc(state.name)}<`))!;
      const cells = row.split("<td").slice(1);
      expect(cells).toHaveLength(4);
      (["divorce/filing-fee", "divorce/residency", "divorce/waiting-period"] as const).forEach((key, i) => {
        const cell = cells[1 + i]!;
        const facts = getFacts(state.code, key);
        const reason = key === "divorce/filing-fee" ? DATA[state.code]!.filingFee.reason : undefined;
        if (facts.length === 0) expect(decoded(cell), `${state.code} ${key}`).toContain(reason ?? "No official figure here yet");
        for (const fact of facts) {
          for (const source of fact.sources) expect(cell).toContain(`href="${esc(source.url)}"`);
          expect(cell).toContain(formatDate(fact.checkedOn, "day"));
        }
      });
    }
  });

  it("stacks under md so the table needs no horizontal page scroll at 320px", async () => {
    const html = await renderPage(DivorceCostByStatePage);
    expect(html).toContain('<table role="table" class="block w-full md:table">');
    expect(html).not.toContain("overflow-x-auto");
  });

  it("the prose counts equal the data", async () => {
    const html = plain(await renderPage(DivorceCostByStatePage));
    const all = Object.values(DATA);
    const fee = all.filter((r) => published(r.filingFee)).length;
    const stated = all.filter((r) => r.filingFee.status === "verified").length;
    const local = all.filter((r) => r.filingFee.status === "set-locally").length;
    const res = all.filter((r) => published(r.residency)).length;
    expect(divorceFactCounts()).toEqual({ filingFee: fee, filingFeeStated: stated, filingFeeSetLocally: local, residency: res });
    expect(html).toContain(`Residency rules are listed for ${res} and waiting periods for `);
    expect(fee).toBe(stated + local);
  });

  it("the page shows no modeled money and has no advice vocabulary", async () => {
    const html = plain(await renderPage(DivorceCostByStatePage)).replace(/&#x27;/g, "\x27");
    expect(html).not.toMatch(/modeled|median|estimated total/i);
    expect(html.replace(/“[^”]*”/g, " ")).not.toMatch(ADVICE);
  });
});

describe("the scope of a filing fee entry is stated next to it", () => {
  const SCOPE = "A filing fee entry covers the charges stated in the source linked with it";
  it("on the comparison page and on a state page that has one", async () => {
    expect(plain(await renderPage(DivorceCostByStatePage))).toContain("A filing fee entry covers only the charges its source states");
    for (const state of STATES) {
      const html = plain(await renderPage(StateHubPage, { state: state.slug } as never));
      expect(html.includes(SCOPE), state.slug).toBe(published(DATA[state.code]!.filingFee));
    }
  });

  it("the page description names the three rules and fits", async () => {
    const description = String((await divorceMetadata()).description);
    expect(description).toMatch(/filing fee, residency rule and waiting period for each state and DC/);
    expect(description.length).toBeLessThanOrEqual(160);
  });
});

describe("state overview pages", () => {
  it.each(STATES.map((s) => [s.name, s.slug, s.code] as const))("%s shows its row only when a fact is published", async (_n, slug, code) => {
    const raw = await renderPage(StateHubPage, { state: slug } as never);
    const row = DATA[code]!;
    const any = published(row.filingFee) || published(row.residency);
    const marker = 'id="divorce-court-facts"';
    expect(raw.includes(marker)).toBe(any);
    if (!any) {
      expect(raw).not.toContain("Residency requirement");
      return;
    }
    const start = raw.indexOf(marker);
    const section = raw.slice(start, raw.indexOf("</section>", start));
    const dds = section.split("<dd>").slice(1).map((d) => d.slice(0, d.indexOf("</dd>")));
    expect(dds).toHaveLength(2);
    KINDS.forEach((kind, i) => {
      const f = row[kind];
      if (!published(f)) {
        expect(decoded(dds[i]!)).toBe(f.reason ?? "No official figure here yet");
        expect(plain(dds[i]!)).not.toMatch(/[\d$]/);
      } else {
        expect(dds[i]).toContain(esc(f.summary!));
        expect(dds[i]).toContain(esc(f.text!));
        for (const s of f.sources!) expect(dds[i]).toContain(`href="${esc(s.url)}"`);
        expect(dds[i]).toContain(`Checked ${formatDate(f.checkedOn!, "day")}`);
      }
    });
  });

  it("positive control: the data has states with no fact at all and states with both", () => {
    const none = Object.values(DATA).filter((r) => !published(r.filingFee) && !published(r.residency));
    const both = Object.values(DATA).filter((r) => published(r.filingFee) && published(r.residency));
    expect(none.length).toBeGreaterThan(0);
    expect(both.length).toBeGreaterThan(0);
  });
});

describe("state divorce cost pages: the filing fee line comes from the same data", () => {
  it.each(STATES.map((s) => [s.name, s.slug, s.code] as const))("%s", async (_n, slug, code) => {
    const raw = await renderPage(StateCategoryPage, { state: slug, slug: "divorce-cost" } as never);
    const html = plain(raw).replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    const shown = getFacts(code, "divorce/filing-fee");
    expect(shown.length > 0).toBe(published(DATA[code]!.filingFee));
    if (shown.length === 0) expect(html).not.toMatch(/filing fee:? \$/i);
    for (const fact of shown) {
      expect(html).toContain(fact.summary);
      for (const source of fact.sources) expect(raw).toContain(`href="${esc(source.url)}"`);
    }
    expect(html).not.toMatch(/\bmedian (?:cost|estimate)\b/);
  });
});

describe("dates", () => {
  it("the page family date is the day its last change was released", () => {
    const rec = getFamilyDate("page:divorce-cost-by-state")!;
    expect(rec.date).toBe(PAGE_DATE);
    expect(rec.basis).toBe("content-changed");
    expect(dateEvidence["page:divorce-cost-by-state"]).toContain("Not verified");
  });
});

describe("divorce court facts: figures a reader at the counter relies on", () => {
  const fee = (code: string) => DATA[code]!.filingFee;
  const page = async (slug: string) =>
    decoded((await renderPage(StateCategoryPage, { state: slug, slug: "divorce-cost" } as never)).replace(/<!-- -->/g, ""));

  it("Tulsa without minor children is the range the clerk lists", () => {
    expect(fee("OK").places![0]).toMatchObject({ name: "Tulsa County", amount: [154.14, 252.14], withChildren: 252.14 });
    expect(fee("OK").amount).toEqual([154.14, 262.14]);
    expect(fee("OK").summary).toContain("$154.14 to $262.14");
  });

  it("New Hampshire's third route is about serving the spouse, not about serving in the military", () => {
    expect(DATA.NH!.residency.summary).toContain("the spouse can be served there");
    expect(DATA.NH!.residency.summary).not.toMatch(/serves there/);
  });

  it("Alaska's military rule says it is the only one listed", () => {
    expect(DATA.AK!.residency.summary).toContain("No rule for others is listed here");
  });

  it("Tennessee gives the clerk's fee that holds outside Hamilton County, and the tax sentence stands before the total with tax", async () => {
    expect(await page("tennessee")).toContain("Court filing fee: $200, or $275 with minor children, plus taxes; in Hamilton County $314.50 or $389.50 in all.");
    const text = fee("TN").text!;
    expect(text.indexOf("do not include state and local litigation taxes")).toBeLessThan(text.indexOf("$314.50"));
  });

  it("filing together is said with its amounts, and the download has the figure with minor children", () => {
    expect(fee("AZ").note).toContain("costs $216.50 to $416.50, or up to $516.50 with minor children");
    expect(fee("OH").note).toContain("costs $225 to $370, or up to $400 with minor children");
    const row = (state: string) => divorceDownloadRows().find((r) => r.state === state)!;
    expect(row("Arizona").filing_together_with_minor_children).toBe("$216.50 to $516.50");
    expect(row("Ohio").filing_together_with_minor_children).toBe("$225 to $400");
  });

  it("a short county figure reaches the highest fee with minor children, and one county alone has none", () => {
    const short = (code: string) => getFacts(code, "divorce/filing-fee")[0]!.amount;
    expect(short("AZ")).toBe("$261 to $411");
    expect(short("OH")).toBe("$275 to $475");
    expect(short("TX")).toBe("$350 to $401");
    expect(short("WA")).toBe("$364");
    expect(short("TN")).toBeNull();
  });

  it("a search description never points at counties it does not name, and keeps the fee with minor children", async () => {
    for (const code of BY_COUNTY) {
      const state = STATES.find((s) => s.code === code)!;
      const description = String((await pairMetadata({ params: Promise.resolve({ state: state.slug, slug: "divorce-cost" }) })).description);
      expect(description, code).not.toContain("counties listed");
      const children = fee(code).withChildren;
      if (children !== undefined && ends(children).at(-1)! > ends(fee(code).amount!).at(-1)!) expect(description, code).toContain("with minor children");
    }
  });

  it("the state overview keeps the words that bound New Jersey's, Michigan's and New York's fee", async () => {
    const hub = async (slug: string) => decoded((await renderPage(StateHubPage, { state: slug } as never)).replace(/<!-- -->/g, ""));
    expect(await hub("new-jersey")).toContain("Divorce court filing fee: $300, or usually $325 with minor children.");
    expect(await hub("michigan")).toContain("Divorce court filing fee: $175, or $255 with custody or parenting time of minor children.");
    expect(await hub("new-york")).toContain("Divorce court filing fee: $210, plus later court fees.");
  });

  it("the by-state table puts a fee's condition before its source links", async () => {
    const html = decoded(await renderPage(DivorceCostByStatePage));
    for (const code of ["AZ", "OH", "FL", "MA"]) {
      const at = html.indexOf(fee(code).note!);
      expect(at, code).toBeGreaterThan(-1);
      expect(html.slice(at - fee(code).summary!.length - 5, at), code).toContain(fee(code).summary!);
    }
  });

  it("New York's later fees are said with their amounts", () => {
    expect(fee("NY").summary).toContain("$95 and $30");
  });
});
