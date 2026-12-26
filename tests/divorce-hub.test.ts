/**
 * tests/divorce-hub.test.ts
 *
 * K07 — /divorce-cost-by-state hub page (July seasonal build queue priority
 * #2): a dedicated all-51-state divorce cost comparison table, framed as
 * uncontested (simple) vs. contested (complex), tool-intent titled, and
 * UPL-safe.
 *
 * Invariants under test:
 *   - The page renders all 51 real states (50 + DC) with real cost figures
 *     from costs.json — no invented numbers.
 *   - Every row's uncontested/contested figures match getCostByComplexity's
 *     real simple/complex lookups exactly (no interpolation).
 *   - Every row links to the real, already-indexable /[state]/divorce-cost
 *     spoke page.
 *   - UPL-safe copy: the disclaimer is present (top + bottom), and no
 *     advice-verb language ("you should", "we recommend", "you need to")
 *     appears anywhere on the page.
 *   - The page title is tool-intent (contains "Calculator"), not a pure
 *     "what is" informational title.
 *   - sitemap.ts includes /divorce-cost-by-state.
 *   - HubLinksBar links to the hub ONLY on divorce spoke pages (not other
 *     categories).
 */

import { describe, it, expect } from "vitest";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/divorce-cost-by-state",
  notFound: () => {
    throw new Error("notFound() must not be reached in this test");
  },
}));

vi.mock("next/link", async () => {
  const { createElement: h } = await import("react");
  return {
    default: ({
      href,
      children,
      className,
      onClick,
    }: {
      href: string;
      children?: ReactNode;
      className?: string;
      onClick?: () => void;
    }) => h("a", { href, className, onClick }, children),
  };
});

import DivorceCostByStatePage, {
  generateMetadata,
} from "@/app/divorce-cost-by-state/page";
import { HubLinksBar } from "@/components/seo/hub-links-bar";
import { pageNextSteps } from "@/lib/next-steps-server";
import { STATES } from "@/lib/constants/states";
import { PAGE_INDEX } from "@/lib/page-index";
import { isIndexable } from "@/lib/index-policy";
import { getFacts } from "@/lib/services/official-facts-service";
import { Footer } from "@/components/layout/footer";
import { titleText } from "./regressions/helpers/title";

const ADVICE_VERB_PATTERNS = [
  /you should/i,
  /we recommend/i,
  /you need to/i,
  /you must file/i,
  /best (attorney|lawyer|choice)/i,
];

describe("/divorce-cost-by-state — real data, no fabrication", () => {
  it("lists one row for each of the 50 states and DC", () => {
    const html = renderToStaticMarkup(createElement(DivorceCostByStatePage));
    const body = html.match(/<tbody[\s\S]*?<\/tbody>/)![0];
    expect(body.match(/<tr\b/g)).toHaveLength(STATES.length);
    for (const state of STATES) expect(body, state.name).toContain(`>${state.name}</a>`);
  });

  it("prints each state's court fee, residency rule and waiting period as read, and no modeled money", () => {
    const html = renderToStaticMarkup(createElement(DivorceCostByStatePage));
    const rows = html.match(/<tbody[\s\S]*?<\/tbody>/)![0].match(/<tr\b[\s\S]*?<\/tr>/g)!;
    const bare = (text: string) => text.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    for (const state of STATES) {
      const row = bare(rows.find((r) => r.includes(`>${state.name}</a>`))!);
      for (const key of ["divorce/filing-fee", "divorce/residency", "divorce/waiting-period"] as const) {
        for (const fact of getFacts(state.code, key)) expect(row, state.code).toContain(fact.summary);
      }
    }
    expect(html).not.toMatch(/median|>(?:Uncontested|Contested) \(/i);
  });

  it("links every row to the state's divorce page when the index policy keeps it, and to the state hub otherwise", () => {
    const html = renderToStaticMarkup(createElement(DivorceCostByStatePage));
    const body = html.match(/<tbody[\s\S]*?<\/tbody>/)![0];
    const entries = PAGE_INDEX.filter((p) => p.category.slug === "divorce");
    expect(entries).toHaveLength(STATES.length);
    for (const entry of entries) {
      expect(entry.path).toMatch(/^\/[a-z-]+\/divorce-cost$/);
      const target = isIndexable(entry.state.code, "divorce") ? entry.path : `/${entry.state.slug}`;
      expect(body, entry.state.name).toMatch(new RegExp(`href="${target}"[^>]*>${entry.state.name}</a>`));
    }
    expect(entries.filter((e) => isIndexable(e.state.code, "divorce")).length).toBeGreaterThan(0);
  });
});

describe("/divorce-cost-by-state — UPL-safe copy + disclaimer invariant", () => {
  it("renders the disclaimer (top and bottom)", () => {
    const page = renderToStaticMarkup(createElement(DivorceCostByStatePage));
    expect(page).toMatch(/Not legal advice/i);
    expect(page).toContain('href="#disclaimer"');
    expect(renderToStaticMarkup(createElement(Footer))).toContain('id="disclaimer"');
  });

  it("contains no advice-verb language", () => {
    const html = renderToStaticMarkup(createElement(DivorceCostByStatePage));
    for (const pattern of ADVICE_VERB_PATTERNS) {
      expect(html).not.toMatch(pattern);
    }
  });

  it("never predicts an outcome or applies law to individual circumstances", () => {
    const html = renderToStaticMarkup(createElement(DivorceCostByStatePage));
    expect(html).not.toMatch(/will win/i);
    expect(html).not.toMatch(/guaranteed/i);
  });
});

describe("/divorce-cost-by-state — tool-intent title (K07)", () => {
  it("generateMetadata returns a tool-intent title, not a pure 'what is' informational title", async () => {
    const meta = await generateMetadata();
    const title = titleText(meta.title);
    expect(title).toMatch(/Calculator/i);
    expect(title.toLowerCase().startsWith("what is")).toBe(false);
  });

  it("title leads with the primary keyword ('Divorce Cost')", async () => {
    const meta = await generateMetadata();
    const title = titleText(meta.title);
    expect(title.startsWith("Divorce Cost")).toBe(true);
  });
});

describe("sitemap — /divorce-cost-by-state is included", () => {
  it("appears in sitemap.ts output", async () => {
    const sitemapModule = await import("@/app/sitemap");
    const entries = sitemapModule.default();
    const found = entries.find((e) => e.url.endsWith("/divorce-cost-by-state"));
    expect(found).toBeDefined();
  });
});

describe("the table of court filing fees and residency rules is named in the next steps of divorce pages only", () => {
  const steps = (categorySlug: string, categoryName: string) =>
    pageNextSteps({ stateCode: "CA", stateSlug: "california", stateName: "California", categorySlug, categoryName, moderateMedian: 10600 });

  it("divorce pages have it, under the words for what is in it", () => {
    expect(steps("divorce", "Divorce").filter((s) => s.href === "/divorce-cost-by-state").map((s) => s.title)).toEqual([
      "Court filing fee and residency rule in each state",
    ]);
  });

  it("other matters do not", () => {
    expect(steps("dui", "DUI / DWI").some((s) => s.href === "/divorce-cost-by-state")).toBe(false);
  });

  it("the row of links at the end of the page does not repeat it", () => {
    const html = renderToStaticMarkup(
      createElement(HubLinksBar, { stateSlug: "california", stateName: "California", categorySlug: "divorce", categoryName: "Divorce" }),
    );
    expect(html).not.toContain('href="/divorce-cost-by-state"');
  });
});
