import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/constants/categories";

describe("r3-truth-R3-W9: no DUI question asserts a classification that differs by state", () => {
  const dui = CATEGORIES.find((c) => c.slug === "dui")!;

  it("no template says how a first DUI is charged", () => {
    const answers = (dui.faqTemplates ?? []).map((t) => t.answerTemplate);
    expect(answers.length).toBeGreaterThan(0);
    for (const answer of answers) expect(answer).not.toMatch(/is charged as a misdemeanor|In most cases|misdemeanor or felony/);
  });
});
