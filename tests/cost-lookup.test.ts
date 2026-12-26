/**
 * Tests for static data repositories and cost-lookup helpers
 * that do NOT require a Supabase connection.
 *
 * Tests cover:
 *   - findCategoryBySlug (category-repository) — static data lookup
 *   - findStateByCode / findStateBySlug (state-repository) — static data lookup
 */

import { describe, it, expect } from "vitest";
import {
  findAllCategories,
  findCategoryBySlug,
} from "@/lib/repositories/category-repository";
import {
  findAllStates,
  findStateByCode,
  findStateBySlug,
} from "@/lib/repositories/state-repository";

describe("findAllCategories — static data", () => {
  it("returns a non-empty array", async () => {
    const cats = await findAllCategories();
    expect(cats.length).toBeGreaterThan(0);
  });

  it("returns exactly 8 categories (one per legal domain)", async () => {
    const cats = await findAllCategories();
    expect(cats).toHaveLength(8);
  });

  it("each category has a non-empty slug and displayName", async () => {
    const cats = await findAllCategories();
    for (const cat of cats) {
      expect(cat.slug).toBeTruthy();
      expect(cat.displayName).toBeTruthy();
    }
  });
});

describe("findCategoryBySlug — normal, boundary, missing cases", () => {
  it("returns the correct category for 'divorce'", async () => {
    const cat = await findCategoryBySlug("divorce");
    expect(cat).not.toBeNull();
    expect(cat?.slug).toBe("divorce");
    expect(cat?.displayName).toBe("Divorce");
  });

  it("returns the correct category for 'immigration'", async () => {
    const cat = await findCategoryBySlug("immigration");
    expect(cat).not.toBeNull();
    expect(cat?.slug).toBe("immigration");
  });

  it("returns null for an unknown slug", async () => {
    const cat = await findCategoryBySlug("unicorn-law");
    expect(cat).toBeNull();
  });

  it("returns null for an empty string slug", async () => {
    const cat = await findCategoryBySlug("");
    expect(cat).toBeNull();
  });

  it("is case-sensitive (uppercase slug returns null)", async () => {
    const cat = await findCategoryBySlug("Divorce");
    expect(cat).toBeNull();
  });
});

// ── Suite: state-repository (static data) ─────────────────────────────────────

describe("findAllStates — static data", () => {
  it("returns a non-empty array", async () => {
    const states = await findAllStates();
    expect(states.length).toBeGreaterThan(0);
  });

  it("returns exactly 51 entries (50 states + DC)", async () => {
    const states = await findAllStates();
    expect(states).toHaveLength(51);
  });

  it("each state has a non-empty code, name, and slug", async () => {
    const states = await findAllStates();
    for (const s of states) {
      expect(s.code).toBeTruthy();
      expect(s.name).toBeTruthy();
      expect(s.slug).toBeTruthy();
    }
  });
});

describe("findStateByCode — normal, boundary, missing cases", () => {
  it("returns the correct state for 'CA'", async () => {
    const s = await findStateByCode("CA");
    expect(s).not.toBeNull();
    expect(s?.code).toBe("CA");
    expect(s?.name).toBe("California");
  });

  it("is case-insensitive (lowercase 'ca' returns California)", async () => {
    const s = await findStateByCode("ca");
    expect(s?.code).toBe("CA");
  });

  it("returns the correct state for 'DC'", async () => {
    const s = await findStateByCode("DC");
    expect(s).not.toBeNull();
    expect(s?.name).toBe("District of Columbia");
  });

  it("returns null for an unknown code", async () => {
    const s = await findStateByCode("ZZ");
    expect(s).toBeNull();
  });

  it("returns null for an empty string", async () => {
    const s = await findStateByCode("");
    expect(s).toBeNull();
  });
});

describe("findStateBySlug — normal, boundary, missing cases", () => {
  it("returns the correct state for 'california'", async () => {
    const s = await findStateBySlug("california");
    expect(s).not.toBeNull();
    expect(s?.code).toBe("CA");
  });

  it("returns the correct state for 'district-of-columbia'", async () => {
    const s = await findStateBySlug("district-of-columbia");
    expect(s).not.toBeNull();
    expect(s?.code).toBe("DC");
  });

  it("returns null for an unknown slug", async () => {
    const s = await findStateBySlug("not-a-state");
    expect(s).toBeNull();
  });

  it("returns null for an empty string", async () => {
    const s = await findStateBySlug("");
    expect(s).toBeNull();
  });
});
