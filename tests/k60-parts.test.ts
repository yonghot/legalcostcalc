import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { PageContents } from "@/components/shared/page-contents";
import { PageHeader } from "@/components/shared/page-header";
import { answerCaption, titleInSentence } from "@/lib/case-caption";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("the words above a figure", () => {
  it("lowers a case title after the colon except a proper name", () => {
    expect(titleInSentence("Some terms to settle")).toBe("some terms to settle");
    expect(titleInSentence("Chapter 13")).toBe("Chapter 13");
    expect(titleInSentence("USCIS review")).toBe("USCIS review");
  });

  it("says whose numbers the figure rests on, for every matter and jurisdiction", () => {
    for (const { code } of STATES) {
      for (const { slug } of CATEGORIES) {
        const at = { mode: "hours" as const, category: slug, stateCode: code, namePlace: false };
        expect(answerCaption({ ...at, kind: "example" })).toBe("Example, not your numbers: if the lawyer spends 10 hours");
        expect(answerCaption({ ...at, kind: "pending" })).toBe("Example, not your choice: if the lawyer spends 10 hours");
        expect(answerCaption({ ...at, kind: "yours" })).toBe("Your numbers");
      }
    }
  });

  it("names the matter and state where the page does not", () => {
    const at = { namePlace: true, mode: "hours" as const, category: "divorce", stateCode: "DC" };
    expect(answerCaption({ ...at, kind: "example" })).toBe(
      "Example, not your numbers: divorce in the District of Columbia, if the lawyer spends 10 hours",
    );
    expect(answerCaption({ ...at, kind: "yours", mode: "quote" })).toBe("Your quote: divorce in the District of Columbia");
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
