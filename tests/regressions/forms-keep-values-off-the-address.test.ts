import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const tsx = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? tsx(join(dir, e.name)) : e.name.endsWith(".tsx") ? [join(dir, e.name).replace(/\\/g, "/")] : [],
  );
const forms = tsx("src").flatMap((file) =>
  [...readFileSync(file, "utf8").matchAll(/<form\b(?:=>|[^>])*>/g)].map((m) => ({ file, tag: m[0] })),
);

describe("a submit button pressed before the script has loaded", () => {
  it("is looked for in every form of the site", () => {
    expect(forms.length).toBeGreaterThanOrEqual(5);
  });

  it.each(forms)(
    "sends nothing from $file (a form without a method puts its values into the address)",
    ({ tag }) => {
      expect(tag).toContain('method="dialog"');
      expect(tag).not.toMatch(/\baction=/);
    },
  );

  it("the site search keeps its words on the screen: no page reads a query, none writes one", () => {
    expect(forms.map((f) => f.file)).toContain("src/components/shared/site-search.tsx");
    const search = ["src/app/search/page.tsx", "src/components/shared/site-search.tsx", "src/lib/site-search.ts"].map((file) => readFileSync(file, "utf8")).join("\n");
    expect(search).not.toMatch(/searchParams|useSearchParams|useRouter|replaceState|pushState|location\./);
  });
});
