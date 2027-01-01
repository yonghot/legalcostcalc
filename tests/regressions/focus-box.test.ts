import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { focusBox } from "@/lib/utils/focus-box";

const moves: string[] = [];
const at = (top: number) => {
  moves.length = 0;
  const box = {
    focus: (o?: FocusOptions) => void moves.push(`focus ${o?.preventScroll}`),
    getBoundingClientRect: () => ({ top, bottom: top + 44 }),
    scrollIntoView: (o: ScrollIntoViewOptions) => void moves.push(`${o.behavior} ${o.block}`),
  };
  vi.stubGlobal("window", { innerHeight: 740 });
  vi.stubGlobal("document", { getElementById: (id: string) => (id === "there" ? box : null) });
};
afterEach(() => vi.unstubAllGlobals());

describe("the box a refused press sends the visitor to", () => {
  it("is moved out from under the sticky header and up from the lower edge, and left alone where it can be seen", () => {
    for (const [top, seen] of [[-20, false], [40, false], [300, true], [690, false]] as const) {
      at(top);
      focusBox("there");
      expect(moves, String(top)).toEqual(seen ? ["focus true"] : ["focus true", "instant center"]);
    }
    at(300);
    focusBox("gone");
    focusBox(undefined);
    expect(moves).toEqual([]);
  });

  it.each([
    "calculator/cost-calculator",
    "calculator/income-line-form",
    "calculator/settlement-estimator-form",
    "calculator/small-estate-form",
    "compare/compare-tool",
    "shared/contact-form",
  ])("%s uses it", (file) => {
    const code = readFileSync(`src/components/${file}.tsx`, "utf8");
    expect(code).toContain("focusBox(");
    expect(code).not.toMatch(/getElementById\([^)]*\)\?\.focus\(/);
  });
});
