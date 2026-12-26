import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import raw from "@/data/seed/costs.json";
import { CaseChooser } from "@/components/calculator/case-chooser";
import { CostCalculator } from "@/components/calculator/cost-calculator";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { PageContents } from "@/components/shared/page-contents";
import { PageHeader } from "@/components/shared/page-header";
import { caseCaption, collectingSentence, titleInSentence } from "@/lib/case-caption";
import { caseRows } from "@/lib/case-rows";
import { CASE_NOTES, CASE_WORDS } from "@/lib/constants/case-words";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { feeRow, splitFeeLine } from "@/lib/fee-lines";
import { getCostForPage } from "@/lib/services/cost-service";
import { presentCommonFees } from "@/lib/verified-fees";

const TIERS = ["simple", "moderate", "complex"] as const;

const seeded = raw as { category: string; state_code: string; common_fees: string[] }[];

/** Every fee line a schedule can be handed: the seeded ones and the checked court fees put over them. */
const lines = [
  ...new Set(seeded.flatMap((r) => [...r.common_fees, ...presentCommonFees(r.common_fees, r.state_code, r.category)])),
];

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("fee lines split into a name and an amount without losing a word", () => {
  it("rebuilds every fee line from its two parts", () => {
    expect(lines.length).toBeGreaterThan(50);
    const plain = (words: string) => words.replace(/–/g, "-").replace(/April 1, 2024/g, "2024-04-01");
    for (const line of lines) {
      const { name, amount } = splitFeeLine(line);
      expect(amount === null ? name : `${name} (${amount})`, line).toBe(line);
      const row = feeRow(line);
      const rest = row.amount ?? row.detail;
      expect(plain(rest === null ? row.name : `${row.name} (${rest})`), line).toBe(plain(line));
    }
  });

  it("puts only a short amount at the end of the dots", () => {
    for (const line of lines) expect((feeRow(line).amount ?? "").length, line).toBeLessThanOrEqual(24);
    expect(feeRow("Court filing fee ($435)")).toEqual({ name: "Court filing fee", amount: "$435", detail: null });
    expect(feeRow("Court filing fee (depends on the state, court and case type)")).toEqual({
      name: "Court filing fee",
      amount: null,
      detail: "depends on the state, court and case type",
    });
  });
});

describe("the words above a figure", () => {
  it("lowers a case title after the colon except a proper name", () => {
    expect(titleInSentence("Some terms to settle")).toBe("some terms to settle");
    expect(titleInSentence("Chapter 13")).toBe("Chapter 13");
    expect(titleInSentence("USCIS review")).toBe("USCIS review");
  });

  it("is true for every matter, tier and jurisdiction", () => {
    for (const state of STATES) {
      for (const { slug } of CATEGORIES) {
        for (const complexity of TIERS) {
          const row = { category: slug, stateCode: state.code, complexity, namePlace: false };
          const title = titleInSentence(CASE_WORDS[slug][complexity].title);
          expect(caseCaption({ ...row, example: true })).toBe(`Example: ${title}`);
          expect(caseCaption({ ...row, example: false })).toBe(`Your choice: ${title}`);
        }
      }
    }
  });

  it("names the matter and state where the page does not", () => {
    const at = (category: string, stateCode: string) =>
      caseCaption({ example: true, namePlace: true, category, stateCode, complexity: "moderate" });
    expect(at("divorce", "CA")).toBe("Example: divorce in California, some terms to settle");
    expect(at("dui", "DC")).toBe("Example: DUI / DWI in the District of Columbia, interlock device and an expert");
    expect(collectingSentence("divorce", "DC")).toBe(
      "Cost data for divorce in the District of Columbia is currently being collected.",
    );
  });
});

describe("FeeSchedule", () => {
  const html = renderToStaticMarkup(
    createElement(FeeSchedule, {
      caption: "Fees",
      rows: [
        { name: "Court filing fee", amount: "$435" },
        { name: "Mediation", detail: "if ordered" },
      ],
    }),
  );

  it("is a table whose dots readers do not hear, with none where there is no amount", () => {
    expect(html).toContain("<caption");
    expect(html.match(/<th [^>]*scope="row"/g)).toHaveLength(2);
    expect(html.match(/aria-hidden="true"[^>]*border-dotted/g)).toHaveLength(2);
    expect(html.match(/border-dotted/g)).toHaveLength(2);
  });

  it("carries the dots on to a short amount, and writes every range the same way", () => {
    const list = renderToStaticMarkup(
      createElement(FeeSchedule, {
        caption: "Fees",
        rows: ["$50-$100", "33% – 40%", "6-12+ months", "3-10% of payments", "$435", "At least 6 months and 1 day"].map((amount) => ({ name: "Fee", amount })),
      }),
    );
    const amounts = [...list.matchAll(/<td[^>]*><span class="flex items-end gap-2"><span aria-hidden="true" class="ml-0\.5 [^"]*border-dotted[^"]*"><\/span><span[^>]*>([^<]*)<\/span>/g)].map((m) => m[1]);
    expect(amounts).toEqual(["$50–$100", "33%–40%", "6–12+ months", "3–10% of payments", "$435", "At least 6 months and 1 day"]);
  });

  it("gives the three cases in order, with range, tier and duration under each", async () => {
    const rows = caseRows(await getCostForPage("divorce", "CA"));
    expect(rows.map((r) => r.name)).toEqual(TIERS.map((t) => CASE_WORDS.divorce[t].title));
    for (const [i, row] of rows.entries()) {
      expect(row.detail.startsWith(["Simple", "Moderate", "Complex"][i])).toBe(true);
      expect(row.detail).toContain("Range $");
      expect(row.detail).toContain("Typical duration: ");
    }
  });
});

describe("CaseChooser", () => {
  const render = (category: string) =>
    renderToStaticMarkup(createElement(CaseChooser, { category, value: "moderate", onChange: () => {} }));

  it("is three native radios in one group, the middle one chosen", () => {
    const html = render("divorce");
    expect(html).toContain("Which is closest to your case?");
    expect(html.match(/type="radio"/g)).toHaveLength(3);
    expect(html.match(/checked=""/g)).toHaveLength(1);
    expect(html).toMatch(/id="case-moderate"[^>]*checked=""/);
    for (const tier of TIERS) expect(html).toContain(CASE_WORDS.divorce[tier].includes);
  });

  it("says under the rows that the chapter is a legal question, on bankruptcy only", () => {
    expect(render("bankruptcy")).toContain(CASE_NOTES.bankruptcy);
    expect(render("divorce")).not.toContain("legal question");
    expect(render("")).toBe("");
  });
});

describe("the calculator before anything is pressed", () => {
  it("keeps the chooser and the button and says so where a pair has no rows", () => {
    const html = renderToStaticMarkup(
      createElement(CostCalculator, { initialCategory: "divorce", initialState: "CA", example: null }),
    );
    expect(html).toContain("Cost data for divorce in California is currently being collected.");
    expect(html).toContain("Which is closest to your case?");
    expect(html).toContain("Calculate Cost");
  });

  it("shows no panel where no row is handed to it", () => {
    const html = renderToStaticMarkup(createElement(CostCalculator, {}));
    expect(html).not.toContain("Example:");
    expect(html).not.toContain("currently being collected");
  });
});

describe("page parts", () => {
  it("PageHeader has the H1, the lead and the quiet date line", () => {
    const html = renderToStaticMarkup(
      createElement(PageHeader, {
        breadcrumbs: [{ name: "Home", href: "/" }],
        title: "Title",
        lead: "Lead",
        updated: { date: "2026-12-24", basis: "content" } as never,
      }),
    );
    expect(html).toMatch(/<h1[^>]*>Title<\/h1>/);
    expect(html).toContain("Lead");
    expect(html).toContain("December");
  });

  it("PageContents keeps at most seven plain links", () => {
    const items = Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, label: `Section ${i}` }));
    const html = renderToStaticMarkup(createElement(PageContents, { items }));
    expect(html.match(/href="#s\d"/g)).toHaveLength(7);
  });
});
