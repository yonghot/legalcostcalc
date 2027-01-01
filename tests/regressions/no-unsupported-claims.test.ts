import { readFileSync, readdirSync, statSync } from "node:fs";
import facts from "@/data/state-facts.json";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import HomePage from "@/app/page";
import AboutPage from "@/app/about/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";
import GuidePage from "@/app/how-legal-fees-work/page";
import ComparePage from "@/app/compare/page";
import DivorceCostByStatePage from "@/app/divorce-cost-by-state/page";
import IncomeLimitsPage from "@/app/chapter-7-income-limits/page";
import SmallEstatePage from "@/app/small-estate-affidavit/page";
import CategoryHubPage from "@/app/category/[category]/page";
import StateHubPage from "@/app/[state]/page";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import { metadata } from "@/app/layout";
import { metadata as aboutMetadata } from "@/app/about/page";
import smallEstates from "@/data/small-estate.json";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, " ");

const UNSUPPORTED: Array<[string, RegExp]> = [
  ["recorded", /\brecorded\b/i],
  ["an estimate that records a figure", /(?<!\bmedical )\brecords? (?:the same|exactly|an?\b|\$)|\brecording (?:an?|more|less|the same)\b/i],
  ["real data", /\breal (?:state-level )?data\b|\breal state-level\b/i],
  ["verified, non-duplicate", /verified,? non-duplicate/i],
  ["quarterly", /\bquarterly\b/i],
  ["source-verified", /source-verified/i],
  ["streamed", /\bstreamed\b/i],
  ["reported quotes", /reported quotes/i],
  ["verification date", /verification date/i],
  ["last verification", /last verification/i],
  ["authoritative", /\bauthoritative\b/i],
  ["official fee schedules as the basis", /(?:compiled from|\buse|\busing|based on|drawn from)[^.]{0,90}\bofficial fee (?:schedules?|information)\b/i],
  ["commitment to accuracy", /commitment to accuracy/i],
  ["typical court filing fees", /typical court filing fees?/i],
  ["bar association resources", /bar association (?:resources|surveys)/i],
  ["public legal-cost surveys", /public legal-cost surveys/i],
  ["exact filing-fee figures", /exact filing[- ]fee/i],
];

function expectClean(label: string, content: string) {
  for (const [name, pattern] of UNSUPPORTED) {
    expect(content, `${label}: ${name}`).not.toMatch(pattern);
  }
}

/** A court's own words ("a recorded deed") are not a claim about this site's figures. */
const withoutFactText = (content: string) =>
  FACT_TEXTS.reduce((rest, quoted) => rest.split(quoted).join(" "), content);
const FACT_TEXTS = (facts as Array<{ label: string; summary: string; exceptions: string[] }>)
  .flatMap((fact) => [fact.summary, fact.label, ...fact.exceptions])
  .concat(smallEstates.flatMap((rule) => [rule.counts, rule.houseText, rule.willText, rule.also, rule.goes, rule.fee].filter((words) => words !== null)))
  .map((quoted) => quoted.replace(/\s+/g, " "))
  .sort((a, b) => b.length - a.length);

describe("K3/K4: pages describe the figures as modeled estimates, never as recorded or verified data", () => {
  const SINGLE_PAGES: Array<[string, () => Promise<string>]> = [
    ["/", () => renderPage(HomePage)],
    ["/about", () => renderPage(AboutPage)],
    ["/legal-cost-statistics", () => renderPage(StatisticsPage)],
    ["/how-legal-fees-work", () => renderPage(GuidePage)],
    ["/compare", async () => renderToStaticMarkup(createElement(ComparePage))],
    ["/divorce-cost-by-state", () => renderPage(DivorceCostByStatePage)],
    ["/chapter-7-income-limits", () => renderPage(IncomeLimitsPage)],
    ["/small-estate-affidavit", () => renderPage(SmallEstatePage)],
    ["/category/divorce", () => renderPage(CategoryHubPage, { category: "divorce" })],
    ["/california", () => renderPage(StateHubPage, { state: "california" })],
  ];

  it.each(SINGLE_PAGES)("%s", async (path, render) => {
    expectClean(path, withoutFactText(text(await render())));
  });

  it("the layout metadata (description, Open Graph, Twitter) makes no unsupported claim", () => {
    const blob = JSON.stringify({
      description: metadata.description,
      og: metadata.openGraph,
      twitter: metadata.twitter,
    });
    expectClean("layout metadata", blob);
    expect(String(metadata.description)).not.toMatch(/based on real data/i);
  });

  it("the About metadata (description, Open Graph, Twitter) makes no unsupported claim", () => {
    expectClean("about metadata", JSON.stringify(aboutMetadata));
  });

  it("the claim matchers catch the earlier trust wording and leave the precedence sentence alone", () => {
    for (const claim of [
      "Authoritative References",
      "compiled from publicly available legal-cost research and official fee schedules",
      "Our cost figures use publicly available legal-cost research and official fee information.",
      "Our methodology, reference sources, and commitment to accuracy.",
      "attorney hourly rates, typical court filing fees, mediation costs, and case-duration data compiled from public legal-cost surveys and bar association resources",
      "Select your state above for exact filing-fee and hourly-rate figures.",
    ]) {
      expect(UNSUPPORTED.some(([, pattern]) => pattern.test(claim)), claim).toBe(true);
    }
    expect(
      UNSUPPORTED.some(([, pattern]) =>
        pattern.test("A later official fee schedule or a provider's written terms should take precedence over the figures shown here."),
      ),
    ).toBe(false);
  });

  it("image-card text in opengraph-image routes makes no unsupported claim", () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) walk(full);
        else if (/^opengraph-image\.tsx$/.test(entry) || /charts.\[file\].route\.tsx$/.test(full)) files.push(full);
      }
    };
    walk(join(process.cwd(), "src", "app"));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toMatch(/source-verified/i);
      expect(source, file).not.toMatch(/\breal data\b/i);
      expect(source, file).not.toMatch(/commitment to accuracy|["']Accuracy["']/);
    }
  });

  it.each(STATES.map((s) => [s.name, s.slug] as const))("%s: every category page", async (_name, stateSlug) => {
    for (const category of CATEGORIES) {
      const slug = `${category.slug}-cost`;
      const html = text(await renderPage(StateCategoryPage, { state: stateSlug, slug } as never));
      expectClean(`/${stateSlug}/${slug}`, withoutFactText(html));
    }
  }, 60_000);
});

describe("K3/K4: a short plain-language method note replaces the claims", () => {
  it("the About page says how the figures are read, what the rate is, and claims no modeled figure", async () => {
    const html = text(await renderPage(AboutPage));
    expect(html).toContain("a second reader checks it against the same page");
    expect(html).toContain("average over all kinds of legal work");
    expect(html).toContain("What we do not have");
    expect(html).not.toMatch(/modeled|median|Nolo/i);
  });

  it("every category hub carries the same note", async () => {
    for (const category of CATEGORIES) {
      const html = text(await renderPage(CategoryHubPage, { category: category.slug }));
      expect(html, category.slug).toContain("court and government figures come from official pages, linked with the day they were read");
    }
  });

  it("a state category page carries the note and promises no refresh schedule", async () => {
    const html = text(await renderPage(StateCategoryPage, { state: "california", slug: "divorce-cost" } as never));
    expect(html).toContain("court and government figures come from the page linked beside each one, on the day shown.");
    expect(html).not.toMatch(/modeled|median/i);
    expect(html).not.toMatch(/refreshed|reviewed and updated|we (?:review|update)/i);
  });

  it("the divorce hub shows court figures with their links, no modeled total and no price guide", async () => {
    const raw = await renderPage(DivorceCostByStatePage);
    expect(text(raw)).not.toMatch(/modeled|median|Nolo|LegalZoom|Bureau of Labor Statistics/i);
    expect(raw).not.toMatch(/href="https?:\/\/[^"]*(?:nolo|legalzoom|alllaw|findlaw)\./i);
    expect(raw).toMatch(/href="https:\/\/[^"]*courts/i);
  });

  it("the home page and About page promise no update cadence", async () => {
    for (const render of [() => renderPage(HomePage), () => renderPage(AboutPage)]) {
      const html = text(await render());
      expect(html).not.toMatch(/regularly updated|data refreshed|we review and update/i);
    }
  });
});
