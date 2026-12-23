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
const SEARCH = "src/app/search/page.tsx";

describe("a submit button pressed before the script has loaded", () => {
  it("is looked for in every form of the site", () => {
    expect(forms.length).toBeGreaterThanOrEqual(5);
  });

  it.each(forms.filter((f) => f.file !== SEARCH))(
    "sends nothing from $file (a form without a method puts its values into the address)",
    ({ tag }) => {
      expect(tag).toContain('method="dialog"');
      expect(tag).not.toMatch(/\baction=/);
    },
  );

  it("site search is the one form that puts its value in the address, on purpose", () => {
    const search = forms.filter((f) => f.file === SEARCH);
    expect(search).toHaveLength(1);
    expect(search[0]!.tag).toContain('action="/search" method="get"');
  });
});
