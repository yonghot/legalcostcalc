import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sameField } from "@/lib/hooks/use-early-input";

const tsx = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? tsx(join(dir, e.name)) : e.name.endsWith(".tsx") ? [join(dir, e.name).replaceAll("\\", "/")] : [],
  );
const files = ["src/app", "src/components"].flatMap(tsx).map((file) => ({ file, src: readFileSync(file, "utf8") }));

const HOOK = "src/lib/hooks/use-early-input.ts";
/** Fields that exist only after a click or a result, so nobody can fill them before hydration. */
const DRAWN_LATER = ["email-my-results", "email-capture", "feedback-widget"];
const nameOf = (file: string) => file.split("/").at(-1)!.replace(".tsx", "");

describe("what a visitor does before the script has loaded", () => {
  const typed = files.filter(({ file, src }) => /<(?:input|select|textarea)\b(?![^>]*\breadOnly\b)/.test(src) && !DRAWN_LATER.includes(nameOf(file)));
  it("is looked for in the consent box, the case rows, the settlement, income and estate fields, the state list, the contact form and the search", () => {
    expect(typed.map(({ file }) => nameOf(file)).sort()).toEqual(["TermsGate", "case-chooser", "contact-form", "income-line-form", "settlement-estimator-form", "site-search", "small-estate-form", "state-jump"]);
  });
  it.each(typed)("what was typed, picked or ticked in $file is replayed", ({ src }) => {
    expect(src).toMatch(/useEarlyInput\(/);
  });
  // The ad script often changes <head> first; React then drops the server's page and builds a new one (error 418).
  it("is read before React can drop the server's page", () => {
    const hook = readFileSync(HOOK, "utf8");
    expect(hook.indexOf("fieldsIn(document)")).toBeGreaterThan(0);
    expect(hook.indexOf("fieldsIn(document)")).toBeLessThan(hook.indexOf("useEffect(() =>"));
  });
  it("goes to the same field of a rebuilt page", () => {
    const field = (id: string, name: string, type: string) => ({ id, name, type });
    const page = () => [field("year", "year", "select-one"), field("", "plan", "radio"), field("", "plan", "radio"), field("terms", "", "checkbox"), field("", "", "text"), field("left", "", "text")];
    const [before, now] = [page(), page()];
    now.forEach((el, i) => expect(sameField(el, now, before)).toBe(before[i]));
    expect(sameField(now[0]!, now, [])).toBeUndefined();
  });
  it("is found again when useId() gave the field another id", () => {
    const [served, rebuilt] = [["_R_lav5ttb_-principal", "_R_lav5ttb_-apr", "_R_1ab_"], ["_r_0_-principal", "_r_0_-apr", "_r_3_"]].map((ids) =>
      ids.map((id) => ({ id, name: "", type: "text" })),
    );
    rebuilt!.forEach((el, i) => expect(sameField(el, rebuilt!, served!)).toBe(served![i]));
    const box = (id: string) => ({ id, name: "", type: "checkbox" });
    expect(sameField(box("_r_0_"), [box("_r_0_")], [box("_R_1ab_")])).toBeUndefined();
  });
  it("never ticks a box by its position, and never carries entries over from another page", () => {
    const [ad, terms] = [{ id: "", name: "", type: "checkbox" }, { id: "", name: "", type: "checkbox" }];
    expect(sameField(terms, [terms], [ad])).toBeUndefined();
    const text = () => ({ id: "", name: "", type: "text" });
    const [gone, kept, now] = [text(), text(), text()];
    expect(sameField(now, [now], [gone, kept])).toBeUndefined();
    expect(readFileSync(HOOK, "utf8")).toContain("if (path !== location.pathname) return;");
  });
  it.each(files.filter(({ file }) => !DRAWN_LATER.includes(nameOf(file))).flatMap(({ file, src }) => [...src.matchAll(/<input\b(?:=>|[^>])*?type="(?:checkbox|radio)"(?:=>|[^>])*>/g)].map((m) => ({ file, tag: m[0], fixed: !src.includes("useId(") }))))(
    "the box in $file has an id or a name to be found by",
    ({ tag, fixed }) => {
      expect(tag).toMatch(fixed ? /\s(?:id|name)=["{]/ : /\s(?:id|name)="/);
    },
  );
});
