import { describe, expect, it } from "vitest";
import type { Metadata } from "next";
import { renderPage } from "./helpers/render";
import StateHubPage, { generateMetadata as stateMetadata } from "@/app/[state]/page";
import CategoryHubPage, { generateMetadata as categoryMetadata } from "@/app/category/[category]/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { MATTER_TABLE_FACTS } from "@/lib/constants/fact-groups";
import { PUBLISHER } from "@/lib/constants/publisher";
import { STATES } from "@/lib/constants/states";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { filingFeeSentences } from "@/lib/services/divorce-court-facts-service";
import { getLawyerRate } from "@/lib/services/lawyer-rate-service";
import { factsByState, getFacts, stateFactGroups } from "@/lib/services/official-facts-service";
import { formatCurrency, proseState } from "@/lib/utils/format";

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

const jsonLd = (html: string): Array<Record<string, unknown>> =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
    JSON.parse(m[1]!.replace(/\\u003c/g, "<")),
  );

const escaped = (value: string) => value.replace(/&/g, "&amp;");

type Hub = [string, () => Promise<string>, () => Promise<Metadata>];

const HUBS: Hub[] = [
  ...STATES.map((s): Hub => [
    `/${s.slug}`,
    () => renderPage(StateHubPage, { state: s.slug }),
    () => stateMetadata({ params: Promise.resolve({ state: s.slug }) }),
  ]),
  ...CATEGORIES.map((c): Hub => [
    `/category/${c.slug}`,
    () => renderPage(CategoryHubPage, { category: c.slug }),
    () => categoryMetadata({ params: Promise.resolve({ category: c.slug }) }),
  ]),
];

const descriptions = new Set<string>();

describe("every hub is dated, attributed and shows no modeled figure", () => {
  it.each(HUBS)("%s", async (path, render, metadata) => {
    const html = await render();
    const body = text(html);
    const article = jsonLd(html).find((n) => n["@type"] === "Article")!;
    expect(article.url).toBe(`${CANONICAL_ORIGIN}${path}`);
    expect((article.author as { name: string }).name).toBe(PUBLISHER.name);
    const shown = body.match(/Updated ([A-Z][a-z]+ \d{1,2}, 20\d\d)/)?.[1];
    expect(new Date(`${shown} UTC`).toISOString().slice(0, 10)).toBe(article.dateModified);

    const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0), `heading ${i}`).toBeLessThanOrEqual(1));

    expect(html).not.toMatch(/<figure\b|\/charts\//);
    expect(body).not.toMatch(/\b(?:modeled|midpoint|median (?:estimate|cost)|moderate[- ]complexity)\b/i);
    expect(html).not.toMatch(/href="https?:\/\/[^"]*(?:nolo|alllaw|findlaw|legalzoom|avvo|thumbtack)\./i);

    const meta = await metadata();
    const description = String(meta.description);
    expect(description.length).toBeGreaterThanOrEqual(70);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(descriptions.has(description), description).toBe(false);
    descriptions.add(description);
  });
});

describe("a state page holds its own rate, once, and every official figure with its source", () => {
  it.each(STATES.map((s) => [s.slug, s.code, s.name] as const))("/%s", async (slug, code, name) => {
    const html = await renderPage(StateHubPage, { state: slug });
    const body = text(html);
    const rate = formatCurrency(getLawyerRate(code)!);
    expect(body).toContain(`Lawyers in ${proseState(name)} charge ${rate} an hour on average`);
    expect(body.split("an hour on average")).toHaveLength(2);
    for (const group of stateFactGroups(code, name)) {
      expect(html).toContain(`id="${group.id}"`);
      for (const fact of group.facts) for (const source of fact.sources) expect(html).toContain(`href="${escaped(source.url)}"`);
    }
    for (const { slug: category } of CATEGORIES) expect(html.split(`id="${category}"`), category).toHaveLength(2);
  });
});

describe("the rows of a state page", () => {
  it("whose name says which figure it is do not name it a second time", async () => {
    const missouri = text(await renderPage(StateHubPage, { state: "missouri" }));
    expect(missouri).toContain("DUI / DWI: first-offense penalty First DWI, reading under .15");
    expect(missouri).toContain("Bankruptcy: Chapter 7 court fee $338 $338 in every bankruptcy court");
    expect(missouri).not.toContain("First DWI penalty First DWI");
  });
});

describe("a matter's table of states shows official figures or says it has none", () => {
  const tabled = CATEGORIES.filter((c) => (MATTER_TABLE_FACTS[c.slug] ?? []).length > 0).map((c) => c.slug);

  it.each(tabled)("/category/%s", async (category) => {
    const html = await renderPage(CategoryHubPage, { category });
    for (const { code, name } of STATES) {
      const keys = MATTER_TABLE_FACTS[category]!;
      for (const key of keys) {
        for (const fact of getFacts(code, key)) {
          for (const source of fact.sources) expect(html, `${name} ${key}`).toContain(`href="${escaped(source.url)}"`);
        }
      }
    }
    const missing = STATES.filter((s) => getFacts(s.code, MATTER_TABLE_FACTS[category]![0]!).length === 0);
    if (category !== "divorce") return void expect(text(html).includes("No official figure here yet")).toBe(missing.length > 0);
    // A divorce fee with no amount says who sets it instead.
    for (const { code, name } of missing) expect(text(html), name).toContain(filingFeeSentences(code)[0]!);
    expect(text(html)).not.toContain("No official figure here yet");
  });

  it("immigration has federal forms, not a table of states", async () => {
    const html = await renderPage(CategoryHubPage, { category: "immigration" });
    for (const form of ["I-130", "I-485", "N-400"]) expect(text(html)).toContain(`USCIS fee, Form ${form}`);
    expect(text(html)).not.toContain("Official figures in each state");
  });
});

describe("the national bankruptcy page", () => {
  it("lists every court's own words on a Chapter 7 lawyer's fee, and the state pages name as many courts", async () => {
    const html = await renderPage(CategoryHubPage, { category: "bankruptcy" });
    const said = [...factsByState("bankruptcy/chapter-7-lawyer-fee").values()].flat();
    expect(said).toHaveLength(4);
    const section = text(html.match(/<section id="chapter-7-lawyer-fee"[\s\S]*?<\/section>/)![0]);
    for (const fact of said) expect(section, fact.state).toContain(fact.summary);
    for (const name of ["California, Eastern District", "Kentucky, Western District", "Missouri, Western District", "South Carolina"]) expect(section).toContain(name);
    expect(html.indexOf('id="chapter-7-lawyer-fee"')).toBeGreaterThan(html.indexOf('id="court-fees"'));
    expect(html.indexOf('id="chapter-7-lawyer-fee"')).toBeLessThan(html.indexOf('id="who-can-file"'));
  });
});
