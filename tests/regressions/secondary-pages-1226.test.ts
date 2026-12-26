import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ContactPage from "@/app/contact/page";
import EmbedPage from "@/app/embed/[state]/[slug]/page";
import SearchPage from "@/app/search/page";
import { ContactForm, fieldOfError, validateContactFields } from "@/components/shared/contact-form";
import { SearchResults } from "@/components/shared/site-search";
import { CATEGORIES } from "@/lib/constants/categories";
import { feeLineText } from "@/lib/fee-lines";
import { INDEXED_PAGES } from "@/lib/index-policy";
import { renderPage } from "./helpers/render";

const search = async (q?: string) =>
  renderToStaticMarkup(
    q === undefined ? createElement(SearchPage) : createElement(SearchResults, { asked: q, pages: INDEXED_PAGES.map((p) => [p.state.code, p.category.slug] as const) }),
  );
const fields = (html: string) => html.match(/<(?:input|textarea)\b[^>]*>/g) ?? [];

describe("the contact page starts with the form", () => {
  it("says what it cannot do, then asks for the message, then the rest", async () => {
    const html = await renderPage(ContactPage as never);
    const refusal = html.indexOf("We do not provide legal advice, represent clients, or comment on individual legal matters.");
    const form = html.indexOf('id="contact-name"');
    expect(refusal).toBeGreaterThan(0);
    expect(form).toBeGreaterThan(refusal);
    expect(html.indexOf("<h2")).toBeGreaterThan(form);
  });

  it("a message about a field stands at that field", () => {
    expect(fieldOfError(validateContactFields("", "", "")!)).toBe("contact-name");
    expect(fieldOfError(validateContactFields("n".repeat(101), "", "")!)).toBe("contact-name");
    expect(fieldOfError(validateContactFields("A", "", "")!)).toBe("contact-email");
    expect(fieldOfError(validateContactFields("A", "not-an-address", "")!)).toBe("contact-email");
    expect(fieldOfError(validateContactFields("A", "a@b.co", "")!)).toBe("contact-message");
    expect(fieldOfError(validateContactFields("A", "a@b.co", "m".repeat(2001))!)).toBe("contact-message");
  });
});

describe("fields a phone does not zoom into", () => {
  it("contact and search type in 16px", async () => {
    const found = [...fields(renderToStaticMarkup(createElement(ContactForm))), ...fields(await search())];
    expect(found).toHaveLength(4);
    for (const field of found) {
      expect(field).toContain("text-base");
      expect(field).not.toContain("text-sm");
    }
  });
});

describe("the search page", () => {
  it("lists every matter when nothing is found, not only when nothing is asked", async () => {
    for (const html of [await search(), await search("zzzzqq")]) {
      for (const { slug } of CATEGORIES) expect(html).toContain(`href="/category/${slug}"`);
    }
    expect(await search("zzzzqq")).toContain("No matching cost pages found.");
  });

  it("finds the page its own example names, and shows results instead of the matters", async () => {
    const example = (await search()).match(/placeholder="e\.g\. ([^"]+)"/)![1];
    const html = await search(example);
    const [matter, state] = example.toLowerCase().split(" cost in ");
    expect(html).toContain(`href="/${state}/${matter}-cost"`);
    expect(html).not.toContain('href="/category/bankruptcy"');
  });
});

describe("the widget's list of costs", () => {
  it("gives dates in words and ranges with a dash, as the page does", async () => {
    expect(feeLineText("USCIS filing fee ($675-$1,440, varies by form; as of 2024-04-01)")).toBe(
      "USCIS filing fee ($675–$1,440, varies by form; as of April 1, 2024)",
    );
    const text = (await renderPage(EmbedPage as never, { state: "california", slug: "immigration-cost" })).replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ");
    expect(text).toContain("since April 1, 2024");
    expect(text).not.toMatch(/\b20\d\d-\d\d-\d\d\b/);
  });
});
