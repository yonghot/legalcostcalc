import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { renderPage } from "./helpers/render";
import MatterPage, { generateMetadata } from "@/app/[state]/[slug]/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { chapter13Lead, chapter13LawyerFee, chapter7LawyerFee } from "@/lib/seo/pair-text";
import { getLawyerRate, LAWYER_RATE_SOURCE } from "@/lib/services/lawyer-rate-service";
import { getFacts } from "@/lib/services/official-facts-service";
import { formatCurrency, proseState } from "@/lib/utils/format";

vi.mock("@/components/calculator/cost-calculator", () => ({ CostCalculator: () => "[hours calculator]" }));

const plain = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

const pages = new Map<string, string>();
beforeAll(async () => {
  for (const { slug: state } of STATES)
    for (const { slug: matter } of CATEGORIES)
      pages.set(`${state}/${matter}`, await renderPage(MatterPage, { state, slug: `${matter}-cost` }));
}, 240_000);
const wrongOn = (check: (html: string, key: string) => boolean) => [...pages].filter(([key, html]) => !check(html, key)).map(([key]) => key);
const lead = (html: string) => plain(html.match(/<\/h1><p[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "");

describe("the state x matter page", () => {
  it("reads nothing from the modeled cost data", () => {
    for (const file of ["src/app/[state]/[slug]/page.tsx", "src/lib/seo/pair-text.ts", "src/lib/seo/state-faq.ts", "src/lib/next-steps-server.ts"])
      expect(readFileSync(file, "utf8"), file).not.toMatch(/cost-service|costs\.json|verified-fees|case-rows|modeled-figures/);
  });

  it("shows no modeled figure on any of the 408 pages", () => {
    expect(pages.size).toBe(408);
    expect(wrongOn((html) => !/median (?:cost|estimate)|\bmodeled\b|typical(?:ly)? \$|#common-fees|fee list on this page/i.test(plain(html)))).toEqual([]);
  });

  it("never says that data is still being collected", () => {
    expect(wrongOn((html) => !/currently being collected/i.test(plain(html)))).toEqual([]);
  });

  it("has the hours calculator, or the settlement form for personal injury", () => {
    expect(wrongOn((html, key) => html.includes("[hours calculator]") !== key.endsWith("/personal-injury"))).toEqual([]);
    expect(wrongOn((html, key) => html.includes('data-visit-calc="settlement_estimator"') === key.endsWith("/personal-injury"))).toEqual([]);
  });

  it("keeps the order: lead, calculator, figures, what moves the hours, help, questions", () => {
    const html = pages.get("florida/bankruptcy")!;
    const marks = ["</h1>", 'id="calculator"', 'id="court-fees"', 'id="lawyer-fee"', 'id="when-costs-come-up"', 'id="chapter-7-waiver"', 'id="keep"', 'id="courts"', 'id="how-costs-work"', 'id="paying-less"', 'id="faq"', 'id="other-costs"', 'id="embed-this"'];
    const at = marks.map((mark) => html.indexOf(mark));
    expect(at.every((position) => position >= 0), String(at)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
});

describe("a bankruptcy page", () => {
  it("opens with the state's rate and credit, the court fees and the Chapter 13 lawyer's fee where one was read", () => {
    for (const { code, slug, name } of STATES) {
      const text = lead(pages.get(`${slug}/bankruptcy`)!);
      expect(text, slug).toContain(`Lawyers in ${proseState(name)} charge ${formatCurrency(getLawyerRate(code)!)} an hour on average ( ${LAWYER_RATE_SOURCE.name}, ${LAWYER_RATE_SOURCE.updated} )`);
      expect(text, slug).toContain("$338 for Chapter 7 and $313 for Chapter 13");
      const fee = chapter13LawyerFee(code);
      expect(Boolean(chapter13Lead(code)), slug).toBe(Boolean(fee));
      const said = chapter7LawyerFee(code);
      const missing = `We have no official figure for what a Chapter 7 lawyer charges in ${proseState(name)}.`;
      expect(text.includes(missing), slug).toBe(said.length === 0);
      expect(text.includes("See what four courts elsewhere have said"), slug).toBe(said.length === 0);
      for (const fact of said) expect(text, slug).toContain(fact.summary);
      expect(text, slug).toContain("If you have a quote, enter it under &quot;I have a flat-fee quote&quot;.");
      if (fee) expect(text, slug).toContain(chapter13Lead(code)!);
    }
    expect(chapter13LawyerFee("FL")).toBe("$5,000");
    expect(chapter13LawyerFee("CA")).toBe("$5,200 to $12,700");
  });

  it("shows what a court said about a Chapter 7 lawyer's fee before the Chapter 13 rule, and only where one did", () => {
    const withFee = STATES.filter(({ code }) => chapter7LawyerFee(code).length > 0).map(({ slug }) => slug);
    expect(withFee).toEqual(["california", "kentucky", "missouri", "south-carolina"]);
    for (const { slug } of STATES) {
      const html = pages.get(`${slug}/bankruptcy`)!;
      const at = html.indexOf('id="chapter-7-lawyer-fee"');
      expect(at >= 0, slug).toBe(withFee.includes(slug));
      if (at >= 0) expect(at, slug).toBeLessThan(html.indexOf('id="lawyer-fee"'));
    }
  });

  it("says once, under its own heading, that a Chapter 13 lawyer's fee is missing", () => {
    for (const { code, slug } of STATES) {
      const html = pages.get(`${slug}/bankruptcy`)!;
      expect(html.match(/id="lawyer-fee"/g), slug).toHaveLength(1);
      const hasRows = !plain(html).includes("We have no court figure for this fee in");
      expect(hasRows || chapter13LawyerFee(code) === null, slug).toBe(true);
    }
    expect(plain(pages.get("texas/bankruptcy")!).split("We have no court figure for this fee in Texas")).toHaveLength(2);
  });

  it("prices no course, having no official figure", () => {
    const section = pages.get("florida/bankruptcy")!.match(/<section id="when-costs-come-up"[\s\S]*?<\/section>/)![0];
    expect(plain(section).match(/\$\d+/g)).toEqual(["$338", "$313"]);
  });

  it("has a title of the question people type and a description that fits, each its own", async () => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const { slug, name } of STATES) {
      const meta = await generateMetadata({ params: Promise.resolve({ state: slug, slug: "bankruptcy-cost" }) });
      const title = (meta.title as { absolute: string }).absolute;
      expect(title.length, title).toBeLessThanOrEqual(60);
      expect(title).toMatch(/^(?:How Much|What) Does a Bankruptcy Lawyer Cost in /);
      expect(title).toContain(name);
      expect(meta.description!.length, meta.description!).toBeLessThanOrEqual(155);
      titles.add(title);
      descriptions.add(meta.description!);
    }
    expect([titles.size, descriptions.size]).toEqual([51, 51]);
  });

  it("describes itself in structured data without a price", () => {
    const html = pages.get("florida/bankruptcy")!;
    expect(html).toContain('"@type":"SoftwareApplication"');
    expect(html).not.toMatch(/"@type":"(?:Offer|MonetaryAmount|AggregateRating)"/);
  });

  it("answers the filing cost and the hourly rate in its questions", () => {
    const faq = plain(pages.get("florida/bankruptcy")!.match(/<section id="faq"[\s\S]*?<\/section>/)![0]);
    expect(faq).toContain("What does it cost to file for bankruptcy in Florida?");
    expect(faq).toContain("Chapter 7 filing fee: $338.");
    expect(faq).toContain("How much does a bankruptcy lawyer charge per hour in Florida?");
    expect(faq).toContain("We have no average for bankruptcy lawyers alone.");
  });
});

describe("the other matters' pages", () => {
  it("have the question people type as title and a description that fits, each its own, with no modeled wording", async () => {
    const titles: string[] = [];
    const descriptions: string[] = [];
    for (const { slug: state } of STATES)
      for (const { slug: matter } of CATEGORIES) {
        const meta = await generateMetadata({ params: Promise.resolve({ state, slug: `${matter}-cost` }) });
        titles.push((meta.title as { absolute: string }).absolute);
        descriptions.push(meta.description!);
      }
    expect(titles.filter((title) => title.length > 60)).toEqual([]);
    expect(descriptions.filter((text) => text.length > 155 || text.length < 70)).toEqual([]);
    expect(descriptions.filter((text) => /\b(median|estimate|range|typical)/i.test(text))).toEqual([]);
    expect([new Set(titles).size, new Set(descriptions).size]).toEqual([408, 408]);
  });

  it("answers the fee of an injury claim as a share, naming a limit only where one was read", () => {
    for (const { code, slug } of STATES) {
      const text = plain(pages.get(`${slug}/personal-injury`)!);
      expect(text, slug).toContain("takes a share of the settlement instead of billing hours");
      expect(text, slug).toContain("What is the fee for an injury claim in");
      const limited = getFacts(code, "fees/contingency-limit").length > 0;
      expect(text.includes("The official rule on that share in"), slug).toBe(limited);
      expect(text.includes("We have no official limit on that share"), slug).toBe(!limited);
      expect(text, slug).not.toMatch(/\$[\d,]+ an hour|there is no limit/i);
    }
  });
});
