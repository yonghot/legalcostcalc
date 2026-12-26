import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");

/** A source host pinned to an amount. A court's own words may still name a site in brackets. */
const FIGURE_THEN_DOMAIN = /\$[\d,]+[^$.]{0,80}\((?:www\.)?(?:uscourts|uscis|clio|bls)\.(?:gov|com|org)\)/i;

const SAMPLE = [
  ["alabama", "bankruptcy"],
  ["wyoming", "immigration"],
  ["hawaii", "real-estate"],
  ["wyoming", "criminal-defense"],
] as const;

describe("K4: no inline source attribution decided by array position", () => {
  it.each(SAMPLE)("%s %s page pins no source host to a figure and no pooled source list", async (state, category) => {
    const page = text(await renderPage(StateCategoryPage, { state, slug: `${category}-cost` }));
    expect(page).not.toMatch(FIGURE_THEN_DOMAIN);
    expect(page).not.toMatch(/Primary source|Sources consulted/i);
  });
});
