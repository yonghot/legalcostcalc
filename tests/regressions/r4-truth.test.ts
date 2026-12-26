import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import AboutPage from "@/app/about/page";
import CategoryHubPage from "@/app/category/[category]/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { labelSources } from "@/lib/utils/format";
import { GUIDE_FACTS } from "@/app/how-legal-fees-work/content";

/* Round 4 (2026-10-28) truth findings that still apply without modeled figures. */

const text = (html: string) =>
  html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ");
const source = (...path: string[]) => readFileSync(join(__dirname, "..", "..", "src", ...path), "utf8");

describe("R4-C07: universal and causal statements that nothing decides are gone", () => {
  it("the about page and the footer make no unsourced claim about the state of legal pricing", async () => {
    expect(text(await renderPage(AboutPage))).not.toMatch(/lack transparency|most go in without any idea/);
    expect(source("components", "layout", "footer.tsx")).not.toMatch(/real\s+costs of legal matters/);
  });

  it("the guide states what the Model Rules say, not what every state does", () => {
    expect(JSON.stringify(GUIDE_FACTS)).not.toMatch(/Every state allows|not on which lawyer is hired/);
    expect(source("app", "how-legal-fees-work", "content.ts")).not.toMatch(/every state has adopted|Every U\.S\. jurisdiction|one of the most common sources of later/);
  });
});

describe("R4-W10: the matter label reads as a noun phrase and keeps acronyms", () => {
  it("every category has a prose label that follows 'a' or 'an', and none is a lower-cased acronym", () => {
    expect(Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.proseLabel]))).toEqual({
      divorce: "divorce",
      dui: "DUI / DWI case",
      "personal-injury": "personal injury case",
      bankruptcy: "bankruptcy",
      "real-estate": "real estate closing",
      "estate-planning": "estate planning or probate matter",
      "criminal-defense": "criminal defense case",
      immigration: "immigration matter",
    });
  });

  it("no page on a sample prints 'dui / dwi', 'an estate planning / probate' or 'an immigration' in running prose", async () => {
    for (const [state, category] of [["michigan", "estate-planning"], ["new-jersey", "immigration"], ["missouri", "dui"]] as const) {
      const body = text(await renderPage(StateCategoryPage, { state, slug: `${category}-cost` }));
      const hit = body.match(/\bdui \/ dwi\b|\ban estate planning \/ probate\b|\ban immigration (?:in|has|costs?)\b|\ba immigration\b/);
      expect(hit?.[0] ?? null, `${state}/${category}`).toBeNull();
    }
    for (const category of ["dui", "estate-planning"]) {
      const body = text(await renderPage(CategoryHubPage, { category }));
      expect(body).not.toMatch(/\bdui \/ dwi\b|\bestate planning \/ probate costs\b(?! across)/);
    }
  });
});

describe("R4-S01: source labels", () => {
  it("never repeat for two pages of one host", () => {
    expect(labelSources(["https://www.uscis.gov/a", "https://uscis.gov/b/"]).map((x) => x.label)).toEqual(["uscis.gov/a", "uscis.gov/b"]);
    expect(labelSources(["https://www.uscis.gov/a", "https://courts.gov/b"]).map((x) => x.label)).toEqual(["uscis.gov", "courts.gov"]);
  });
});
