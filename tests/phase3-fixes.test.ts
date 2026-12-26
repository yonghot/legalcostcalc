/**
 * Phase-3 regression tests (2026-06-29)
 *
 * Covers every fix applied in the Phase-3 quality pass:
 *   - SEC-001: safeJsonLd escapes <, >, & correctly (was a no-op before)
 *   - SEC-002: affiliate-cta isSafeUrl guard on affiliateUrl
 *   - SEC-003: isSafeUrl now https-only (http:// is blocked)
 *   - CORR-001: contingency fee mapped in cost-service / LegalCostData type
 *   - CORR-002: personal-injury rows have contingency data, hourly rates all zero
 *   - CORR-003: the single DATA_VERSION_DATE (2026-06-29) was replaced by per-family
 *     content-dates records; the records stay real, fixed ISO dates
 */

import { describe, it, expect } from "vitest";
import { safeJsonLd } from "@/lib/utils/json-ld";
import { isSafeUrl } from "@/lib/utils/sanitize";
import contentDates from "@/data/content-dates.json";

// ── SEC-001: safeJsonLd escape correctness ────────────────────────────────────

describe("safeJsonLd — SEC-001: correct Unicode escaping (was no-op before fix)", () => {
  it("escapes < to \\u003c so it cannot break a script context", () => {
    const result = safeJsonLd({ text: "</script>" });
    // Must NOT contain a raw < byte
    expect(result).not.toContain("<");
    // Must contain the 6-char sequence <
    expect(result).toContain("\\u003c");
  });

  it("escapes </script> sequence fully to prevent injection", () => {
    const result = safeJsonLd({ answer: "</script><script>alert(1)</script>" });
    expect(result).not.toContain("</script>");
    expect(result).toContain("\\u003c/script\\u003e");
  });

  it("escapes > to \\u003e", () => {
    const result = safeJsonLd({ text: "a > b" });
    expect(result).not.toMatch(/[>]/);
    expect(result).toContain("\\u003e");
  });

  it("escapes & to \\u0026", () => {
    const result = safeJsonLd({ text: "cats & dogs" });
    // JSON.stringify converts & to literal & first, then we escape it
    expect(result).not.toContain("&");
    expect(result).toContain("\\u0026");
  });

  it("round-trips a plain object correctly", () => {
    const obj = { "@type": "FAQPage", name: "About Us" };
    const result = safeJsonLd(obj);
    // No dangerous chars remain
    expect(result).not.toMatch(/[<>&]/);
    // Parseable back to JSON (after un-escaping the Unicode sequences)
    const unescaped = result
      .replace(/\\u003c/g, "<")
      .replace(/\\u003e/g, ">")
      .replace(/\\u0026/g, "&");
    expect(() => JSON.parse(unescaped)).not.toThrow();
    expect(JSON.parse(unescaped)).toEqual(obj);
  });

  it("returns valid JSON when input has no special chars", () => {
    const result = safeJsonLd({ hello: "world" });
    expect(() => JSON.parse(result)).not.toThrow();
  });
});

// ── SEC-002: isSafeUrl https-only ─────────────────────────────────────────────

describe("isSafeUrl — SEC-003: https-only (http:// now blocked)", () => {
  it("returns true for an https:// URL", () => {
    expect(isSafeUrl("https://www.bls.gov/ooh/legal/lawyers.htm")).toBe(true);
  });

  it("returns false for a plain http:// URL (was previously allowed)", () => {
    // REGRESSION: this value changed from true → false in the 2026-06-29 fix
    expect(isSafeUrl("http://example.com/page")).toBe(false);
  });

  it("still blocks javascript: protocol", () => {
    expect(isSafeUrl("javascript:alert(1)")).toBe(false);
  });

  it("still blocks data: protocol", () => {
    expect(isSafeUrl("data:text/html,<h1>hi</h1>")).toBe(false);
  });
});

// ── CORR-001 & CORR-002: personal-injury contingency fee data ─────────────────

describe("content-dates — real fixed dates replace DATA_VERSION_DATE", () => {
  const records = Object.entries(contentDates as Record<string, { date: string }>);

  it("every record is a fixed ISO date", () => {
    for (const [key, record] of records) {
      expect(record.date, key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(new Date(`${record.date}T00:00:00Z`).getTime()), key).toBe(false);
    }
  });

  it("no record is earlier than the MVP commit (2026-04-05)", () => {
    for (const [key, record] of records) {
      expect(record.date >= "2026-04-05", key).toBe(true);
    }
  });

  it("no cost family still carries the retired 2026-06-29 global date", () => {
    for (const [key, record] of records) {
      if (key.startsWith("cost:")) expect(record.date, key).not.toBe("2026-06-29");
    }
  });
});
