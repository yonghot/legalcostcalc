import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import "./regressions/helpers/render";
import { ogImages } from "./regressions/helpers/chart-image";
import { GET } from "@/app/charts/[file]/route";
import { generateMetadata as statisticsMetadata } from "@/app/legal-cost-statistics/page";
import { generateMetadata as divorceMetadata } from "@/app/divorce-cost-by-state/page";
import { metadata as incomeMetadata } from "@/app/chapter-7-income-limits/page";
import { metadata as smallEstateMetadata } from "@/app/small-estate-affidavit/page";
import { DEFAULT_OG_IMAGE } from "@/lib/seo";

const source = (file: string) => readFileSync(path.resolve(__dirname, "..", file), "utf8");
const ask = async (file: string) =>
  (await GET(new Request("http://localhost/"), { params: Promise.resolve({ file }) })).status;

describe("the old chart addresses, which drew modeled figures", () => {
  it.each([
    "average-legal-cost-by-matter-type.png",
    "uncontested-vs-contested-divorce-cost-by-state.png",
    "divorce-cost-by-state.png",
    "texas-legal-costs-by-matter-type.png",
    "california-divorce-cost-by-complexity.png",
    "california-divorce-cost-by-complexity-phone.png",
  ])("%s answers 410", async (file) => {
    expect(await ask(file)).toBe(410);
  });

  it("a name that was never a chart is a 404", async () => {
    expect(await ask("logo.png")).toBe(404);
  });
});

describe("CODE-05: share images", () => {
  it.each([
    ["/legal-cost-statistics", statisticsMetadata],
    ["/divorce-cost-by-state", divorceMetadata],
    ["/chapter-7-income-limits", async () => incomeMetadata],
    ["/small-estate-affidavit", async () => smallEstateMetadata],
  ] as const)("%s shares the site's card", async (_path, metadata) => {
    expect(ogImages(await metadata())).toEqual([DEFAULT_OG_IMAGE]);
  });

  it("the card has no rating, superlative or made-up date", () => {
    const card = source("src/app/opengraph-image.tsx").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    expect(card).not.toMatch(/rating|stars|#1\b|best in|cheapest|guaranteed|new Date\(\)/i);
  });

  it("every page's metadata asks for the large card", () => {
    expect(source("src/lib/seo.ts")).toMatch(/card:\s*["']summary_large_image["']/);
  });
});
