import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import { STATES } from "@/lib/constants/states";

const ZERO_HOURLY: Array<[string, RegExp]> = [
  ["a $0-$0 band", /\$0\s*[–-]\s*\$0/],
  ["$0 an hour", /\$0 an hour/],
  ["$0/hr", /\$0\/hr/],
  ["at $0", /\bat \$0\b/],
  ["professional time", /professional time/i],
];

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");

describe("K4: personal injury pages never print a zero hourly rate", () => {
  it.each(STATES.map((s) => [s.name, s.slug] as const))("%s personal injury page", async (_name, slug) => {
    const page = text(await renderPage(StateCategoryPage, { state: slug, slug: "personal-injury-cost" }));
    for (const [label, pattern] of ZERO_HOURLY) expect(page, `${slug}: ${label}`).not.toMatch(pattern);
    expect(page).toMatch(/share of (?:the|a|any) (?:settlement|recovery)|contingen/i);
  });
});
