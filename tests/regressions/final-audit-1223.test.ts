import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import StateHubPage from "@/app/[state]/page";
import UpdatesPage from "@/app/updates/page";
import { getDivorceFacts } from "@/lib/services/divorce-court-facts-service";
import { STATES } from "@/lib/constants/states";

const visibleText = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ").replace(/ ([.,;:])/g, "$1");
const page = async (state: string, slug: string) => visibleText(await renderPage(StateCategoryPage, { state, slug }));

describe("place names", () => {
  it("District of Columbia takes 'the' in headings and captions", async () => {
    const cost = await page("district-of-columbia", "divorce-cost");
    expect(cost).toContain("How Much Does a Divorce Cost in the District of Columbia?");
    expect(cost).not.toMatch(/\bin District of Columbia\b/);
    const hub = visibleText(await renderPage(StateHubPage, { state: "district-of-columbia" }));
    expect(hub).not.toMatch(/\bin District of Columbia\b/);
  });
});

describe("fees and sources", () => {
  it("every bankruptcy page gives the Chapter 7 and the Chapter 13 court fee", async () => {
    for (const s of STATES) {
      const text = await page(s.slug, "bankruptcy-cost");
      expect(text, s.slug).toContain("$338");
      expect(text, s.slug).toContain("$313");
    }
  }, 60_000);

  it("divorce facts: Michigan names parenting time, South Dakota nests no parentheses and links a page", () => {
    expect(getDivorceFacts("MI").filingFee).toMatchObject({ summary: expect.stringContaining("custody or parenting time") });
    expect(getDivorceFacts("SD").filingFee).toMatchObject({ summary: expect.stringMatching(/^[^()]+$/) });
    const residency = getDivorceFacts("SD").residency;
    expect(residency.status === "not-verified" ? [] : residency.sources.map((s) => s.url)).toEqual(["https://sdlegislature.gov/Statutes/25-4-30"]);
  });

  it("the update that prints the California fee links the court's page", async () => {
    expect(await renderPage(UpdatesPage)).toMatch(/href="https:\/\/selfhelp\.courts\.ca\.gov\/[^"]+"/);
  });
});
