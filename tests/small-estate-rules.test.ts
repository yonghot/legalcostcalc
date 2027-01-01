import { describe, expect, it } from "vitest";
import rules from "@/data/small-estate.json";
import type { SmallEstateRule } from "@/lib/types/small-estate";
import { addDays, addYears, checkEstate, daysBetween, isDeathDate, localDay, type EstateEntries } from "@/lib/utils/small-estate";

const TODAY = "2027-01-02";
const ALL = rules as unknown as SmallEstateRule[];
const BASE: SmallEstateRule = {
  state: "XX",
  route: "Small estate affidavit",
  kind: "holder",
  confirmed: true,
  limit: 50_000,
  limitText: "$50,000",
  periods: [],
  since: null,
  freeAfter: null,
  noHouse: null,
  spouse: null,
  counts: null,
  wait: 30,
  waitText: "30 days after the death",
  house: "apart",
  houseWithWill: null,
  houseShort: "Needs its own route",
  houseText: null,
  will: "either",
  willText: null,
  also: null,
  goes: null,
  fee: null,
  other: [],
  form: null,
  sources: [],
  checkedOn: TODAY,
};
const entries = (more: Partial<EstateEntries> = {}): EstateEntries => ({
  value: 40_000,
  death: "2026-11-20",
  house: false,
  will: false,
  spouse: false,
  ...more,
});
const check = (r: Partial<SmallEstateRule>, e: Partial<EstateEntries> = {}) => checkEstate({ ...BASE, ...r }, entries(e), TODAY);

describe("days", () => {
  it("counts over the end of a month, a leap day and a change of clocks", () => {
    expect(addDays("2026-12-03", 30)).toBe("2027-01-02");
    expect(addDays("2028-02-01", 30)).toBe("2028-03-02");
    expect(addDays("2026-03-01", 45)).toBe("2026-04-15");
    expect(daysBetween("2026-10-25", "2026-11-24")).toBe(30);
    expect(addYears("2024-02-29", 2)).toBe("2026-03-01");
    expect(localDay(new Date(2027, 0, 2, 23, 59))).toBe("2027-01-02");
  });

  it("takes a day of death that exists, is not in the future and not before 1900", () => {
    for (const good of ["2027-01-02", "1987-06-30", "2024-02-29"]) expect(isDeathDate(good, TODAY), good).toBe(true);
    for (const bad of ["", "2027-01-03", "2026-02-29", "1899-12-31", "2026-13-01", "26-01-01", "0026-01-01"]) {
      expect(isDeathDate(bad, TODAY), bad).toBe(false);
    }
  });
});

describe("the limit and the wait", () => {
  it("fits at the limit, and not a cent over it", () => {
    expect(check({}, { value: 50_000 })).toMatchObject({ verdict: "fits", limit: 50_000, gap: 0 });
    expect(check({}, { value: 50_000.01 })).toMatchObject({ verdict: "over", gap: 0.01 });
    expect(check({}, { value: 35_250.5 })).toMatchObject({ verdict: "fits", gap: 14_749.5 });
  });

  it("holds the wait through its last day", () => {
    expect(check({}, { death: "2026-12-03" })).toMatchObject({ verdict: "waiting", waitEnds: "2027-01-02", daysLeft: 0 });
    expect(check({}, { death: "2026-12-02" })).toMatchObject({ verdict: "fits", waitEnds: "2027-01-01", daysLeft: 0 });
    expect(check({}, { death: "2027-01-02" })).toMatchObject({ verdict: "waiting", waitEnds: "2027-02-01", daysLeft: 30 });
    expect(check({ wait: 0 }, { death: TODAY })).toMatchObject({ verdict: "fits", waitEnds: null });
    expect(check({ wait: null }, { death: TODAY })).toMatchObject({ verdict: "fits", waitEnds: null });
  });

  it("puts a value over the limit before a wait that is not over", () => {
    expect(check({}, { value: 60_000, death: TODAY }).verdict).toBe("over");
  });

  it("takes the limit of the date of death where it goes by that", () => {
    const periods = [
      { from: null, to: "2025-03-31", limit: 30_000 },
      { from: "2025-04-01", to: "2026-12-31", limit: 50_000 },
    ];
    expect(check({ periods }, { death: "2025-03-31" })).toMatchObject({ verdict: "over", limit: 30_000 });
    expect(check({ periods }, { death: "2025-04-01" })).toMatchObject({ verdict: "fits", limit: 50_000 });
    const later = [{ from: "2022-07-01", to: null, limit: 50_000 }];
    expect(check({ periods: later }, { death: "2022-06-30" })).toMatchObject({ verdict: "no-figure", limit: null, period: later[0], lastKnown: false });
  });

  it("holds a death after the last known limit against that limit, and says so", () => {
    const periods = [{ from: "2026-01-01", to: "2026-12-31", limit: 50_000 }];
    expect(check({ periods }, { death: "2026-12-31" })).toMatchObject({ verdict: "waiting", limit: 50_000, lastKnown: false });
    expect(check({ periods, wait: 0 }, { death: "2027-01-01" })).toMatchObject({ verdict: "fits", limit: 50_000, period: periods[0], lastKnown: true });
    expect(check({ periods }, { death: "2027-01-01", value: 51_000 })).toMatchObject({ verdict: "over", gap: 1_000, lastKnown: true });
  });

  it("drops the limit when the death is long enough ago", () => {
    const more = { freeAfter: 2, wait: 0 };
    expect(check(more, { value: 900_000, death: "2025-01-02" })).toMatchObject({ verdict: "over", free: false });
    expect(check(more, { value: 900_000, death: "2025-01-01" })).toMatchObject({ verdict: "fits", free: true, limit: null });
  });

  it("marks a death before the day the limit took effect, unless the value is within the limit before it", () => {
    const since = { day: "2026-07-01", was: 30_000, text: null };
    expect(check({ since }, { death: "2026-06-30" }).beforeChange).toBe(true);
    expect(check({ since }, { death: "2026-07-01" }).beforeChange).toBe(false);
    expect(check({ since }, { death: "2026-06-30", value: 30_000 }).beforeChange).toBe(false);
    expect(check({ since: { ...since, was: null } }, { death: "2026-06-30", value: 1 }).beforeChange).toBe(true);
  });

  it("keeps no dollar limit and no confirmed limit apart", () => {
    expect(check({ limit: null })).toMatchObject({ verdict: "fits", limit: null });
    expect(check({ limit: null, confirmed: false })).toMatchObject({ verdict: "no-figure", limit: null });
  });
});

describe("a house, a will, a spouse", () => {
  it("stops only for a house that closes the route", () => {
    expect(check({ house: "barred" }, { house: true }).verdict).toBe("house");
    expect(check({ house: "barred" }).verdict).toBe("fits");
    for (const house of ["apart", "passes", "ask"] as const) expect(check({ house }, { house: true }).verdict, house).toBe("fits");
    const mixed = { house: "passes", houseWithWill: "barred" } as const;
    expect(check(mixed, { house: true }).verdict).toBe("fits");
    expect(check(mixed, { house: true, will: true }).verdict).toBe("house");
    expect(check(mixed, { will: true }).verdict).toBe("fits");
  });

  it("stops for a will where the route is only for a death without one", () => {
    expect(check({ will: "none" }, { will: true }).verdict).toBe("will");
    expect(check({ will: "none" }).verdict).toBe("fits");
  });

  it("uses the spouse's own limit only when the answer is yes", () => {
    const spouse = { limit: 100_000, question: "?" };
    expect(check({ spouse }, { value: 90_000 }).verdict).toBe("over");
    expect(check({ spouse }, { value: 90_000, spouse: true })).toMatchObject({ verdict: "fits", limit: 100_000, gap: 10_000 });
    expect(check({}, { value: 90_000, spouse: true }).verdict).toBe("over");
  });

  it("uses the lower limit for belongings where there is no house", () => {
    const more = { limit: 275_000, noHouse: 75_000 };
    expect(check(more, { value: 80_000 })).toMatchObject({ verdict: "over", limit: 75_000, gap: 5_000 });
    expect(check(more, { value: 80_000, house: true })).toMatchObject({ verdict: "fits", limit: 275_000 });
  });
});

describe("the 51 places", () => {
  it("hold what the page prints, in plain shape", () => {
    expect(ALL).toHaveLength(51);
    for (const r of ALL) {
      expect(r.route, r.state).toBeTruthy();
      expect(r.limitText, r.state).toBeTruthy();
      expect(r.sources.length, r.state).toBeGreaterThan(0);
      for (const url of [...r.sources.map((s) => s.url), ...(r.form ? [r.form.url] : [])]) {
        expect(new URL(url).protocol, `${r.state} ${url}`).toBe("https:");
      }
      for (const part of r.limit === null ? [] : r.noHouse ? [r.noHouse, r.limit - r.noHouse] : [r.limit]) {
        expect(r.limitText, r.state).toContain(`$${part.toLocaleString("en-US")}`);
      }
      if (!r.confirmed) expect([r.limit, r.periods.length], r.state).toEqual([null, 0]);
      r.periods.forEach((p, i) => {
        if (i > 0) expect(p.from, r.state).toBe(addDays(r.periods[i - 1]!.to!, 1));
      });
      if (r.wait) expect(r.waitText, r.state).toContain(r.state === "NJ" ? "sixth day" : String(r.wait));
      if (r.wait === 0) expect(r.waitText, r.state).toMatch(/^None/);
      if (r.wait === null) expect(r.waitText, r.state).toMatch(/^(None (found|on)|Not confirmed)/);
    }
  });

  it("answer as their laws read", () => {
    const of = (state: string, more: Partial<EstateEntries>) => checkEstate(ALL.find((r) => r.state === state)!, entries(more), TODAY);
    expect(of("CA", { value: 200_000, death: "2024-05-01" })).toMatchObject({ verdict: "over", limit: 184_500, gap: 15_500 });
    expect(of("CA", { value: 200_000 })).toMatchObject({ verdict: "fits", limit: 208_850, waitEnds: "2026-12-30" });
    expect(of("CO", { value: 80_000, death: "2027-01-01" })).toMatchObject({ verdict: "waiting", limit: 88_000, lastKnown: true });
    expect(of("ME", { value: 50_000, death: "2024-07-01" })).toMatchObject({ verdict: "over", limit: 49_700 });
    expect(of("PA", { value: 30_000, death: "2013-08-30" })).toMatchObject({ verdict: "over", limit: 25_000 });
    expect(of("NJ", { value: 45_000, spouse: true })).toMatchObject({ verdict: "fits", limit: 50_000 });
    expect(of("WY", { value: 300_000, death: "2025-06-30" })).toMatchObject({ verdict: "over", limit: 200_000 });
    expect(of("TX", { will: true }).verdict).toBe("will");
    expect(of("MI", { house: true }).verdict).toBe("house");
    expect(of("LA", { house: true, will: true }).verdict).toBe("house");
    expect(of("FL", { value: 400_000, death: "2024-12-31" })).toMatchObject({ verdict: "fits", free: true });
    expect(of("OR", { value: 100_000 })).toMatchObject({ verdict: "over", limit: 75_000 });
    expect(of("OH", { value: 90_000, spouse: true }).verdict).toBe("fits");
    expect(of("GA", { value: 2_000_000 })).toMatchObject({ verdict: "fits", limit: null });
    expect(of("ID", {}).verdict).toBe("no-figure");
  });
});
