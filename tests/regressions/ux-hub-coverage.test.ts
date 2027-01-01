import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import CategoryHubPage, { generateMetadata } from "@/app/category/[category]/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { MATTER_TABLE_FACTS } from "@/lib/constants/fact-groups";
import { STATES } from "@/lib/constants/states";

describe("UX P1-4: a category hub states how many states its table lists", () => {
  for (const category of CATEGORIES.filter((c) => (MATTER_TABLE_FACTS[c.slug] ?? []).length > 0)) {
    it(`${category.slug}: the intro and the meta description match the list`, async () => {
      const html = await renderPage(CategoryHubPage, { category: category.slug });
      expect(STATES.filter(({ slug }) => html.split(` id="${slug}"`).length !== 2).map(({ slug }) => slug)).toEqual([]);
      expect(html.replace(/<!-- -->/g, "")).toContain("All 50 states and the District of Columbia are listed.");
      const meta = await generateMetadata({ params: Promise.resolve({ category: category.slug }) });
      expect(String(meta.description)).toMatch(category.slug === "criminal-defense" ? /in the \d+ states read so far/ : /all 50 states and DC/);
    });
  }
});
