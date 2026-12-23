import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import {
  assumptionItems,
  calculationBlocks,
  clusterSentence,
  consistencySentence,
  datasetSentences,
  movementSentences,
  rateGroupSentences,
  trajectorySentence,
} from "@/lib/seo/state-context";
import { buildStateFaq } from "@/lib/seo/state-faq";
import {
  NAME_RE,
  collect,
  money,
  nameToCode,
  seedRow,
  seedTable,
  strictRank,
  tierRow,
  usd,
  type Page,
  type Tier,
} from "./helpers/k4a-oracle";

/*
 * Adversarial review round 1 (r1-truth-*): sentences whose claim the page's own numbers contradict.
 * Each check recomputes the relation from the seed rows and holds on every page that prints the sentence.
 */

const ownMedian = (p: Page, tier: Tier = "moderate") => tierRow(p, tier)?.median;
const namesIn = (text: string) => [...text.matchAll(new RegExp(NAME_RE, "g"))].map((m) => m[1]!);

function descending(p: Page) {
  const table = seedTable(p.category, "moderate");
  const sorted = [...table].sort((a, b) => b.median - a.median);
  return { table, sorted, position: sorted.findIndex((r) => r.code === p.code) + 1 };
}

describe("r1-truth-TXT-01: 'as many as N places' counts one direction", () => {
  it("N is the larger of the states within three percent strictly above and at or below", () => {
    const v = collect((p) => {
      const item = assumptionItems(p.ctx, p.label).find((i) => /past as many as \d+ places/.test(i));
      if (!item) return [];
      const stated = Number(item.match(/past as many as (\d+) places/)![1]);
      const own = ownMedian(p)!;
      const peers = seedTable(p.category, "moderate").filter(
        (r) => r.code !== p.code && Math.abs(r.median - own) / own <= 0.03,
      );
      const reach = Math.max(peers.filter((r) => r.median > own).length, peers.filter((r) => r.median <= own).length);
      return stated === reach ? [] : [`says ${stated}, one direction reaches ${reach}`];
    });
    expect(v).toEqual([]);
  });
});

describe("r1-truth-TXT-02: a state with nobody within three percent does not 'move several places'", () => {
  it("clusterSentence says the rank holds when no state is within three percent", () => {
    let seen = 0;
    const v = collect((p) => {
      const own = ownMedian(p)!;
      const near = seedTable(p.category, "moderate").filter((r) => r.code !== p.code && Math.abs(r.median - own) / own <= 0.03);
      if (near.length > 0) return [];
      seen++;
      const text = clusterSentence(p.ctx) ?? "";
      const out: string[] = [];
      if (/several places/.test(text)) out.push(`cluster sentence moves the state several places: ${text}`);
      if (!/rank would hold/.test(text)) out.push(`cluster sentence does not say the rank would hold: ${text}`);
      return out;
    });
    expect(seen).toBeGreaterThan(0);
    expect(v).toEqual([]);
  });
});

describe("r1-truth-TXT-03: 'not the middle of the band' only when the gaps differ", () => {
  it("the dataset sentence matches the two gaps it prints", () => {
    const v = collect((p) => {
      const text = datasetSentences(p.ctx).join(" ");
      const m = text.match(/(\$[\d,]+) above the (\$[\d,]+) floor, (\$[\d,]+) under the (\$[\d,]+) ceiling/);
      if (!m) return ["gap clause missing"];
      const equal = money(m[1]!) === money(m[3]!);
      const saysNotMiddle = /not the middle of the band/.test(text);
      const saysMiddle = /(?:also|and) the middle of the band/.test(text);
      if (equal && saysNotMiddle) return [`${m[0]} is called not the middle`];
      if (equal && !saysMiddle) return [`${m[0]} is not called the middle`];
      if (!equal && !saysNotMiddle) return [`${m[0]} is not called off-centre`];
      return [];
    });
    expect(v).toEqual([]);
  });
});

/** The five nearest states on one side, plus any state level with the fifth. */
const throughFifth = (values: number[]) => {
  const fifth = values[Math.min(5, values.length) - 1];
  return fifth === undefined ? 0 : values.lastIndexOf(fifth) + 1;
};

describe("r1-truth-TXT-04: the number of places matches the states named", () => {
  it("'Climbing N places' and 'N places down' name exactly N states", () => {
    let checked = 0;
    const v = collect((p) => {
      const { sorted } = descending(p);
      const text = movementSentences(p.ctx, p.label).join(" ");
      const out: string[] = [];
      const up = text.match(/Passing the (nearest state|(\d+) nearest states) above \((.+?)\) takes an increase of more than/);
      const upExpected = throughFifth(sorted.map((r) => r.median).filter((m) => m > ownMedian(p)!).reverse());
      if (upExpected > 0) {
        checked++;
        if (!up) out.push("climbing sentence missing");
        else if (Number(up[2] ?? 1) !== upExpected || namesIn(up[3]!).length !== upExpected) {
          out.push(`climbing sentence says ${up[1]} and names ${namesIn(up[3]!).length}, expected ${upExpected}`);
        }
      }
      const down = text.match(/Passing under the (nearest state|(\d+) nearest states) below \((.+?)\) takes a fall of more than/);
      const downExpected = throughFifth(sorted.map((r) => r.median).filter((m) => m < ownMedian(p)!));
      if (downExpected > 0) {
        checked++;
        if (!down) out.push("down sentence missing");
        else if (Number(down[2] ?? 1) !== downExpected || namesIn(down[3]!).length !== downExpected) {
          out.push(`down sentence says ${down[1]} and names ${namesIn(down[3]!).length}, expected ${downExpected}`);
        }
      }
      return out;
    });
    expect(checked).toBeGreaterThan(500);
    expect(v).toEqual([]);
  });
});

/** States level with the page's state are neither side of its cost pairing; states level with each other share a side. */
function costSides(p: Page) {
  const own = ownMedian(p)!;
  const table = seedTable(p.category, "moderate");
  const nameOf = (code: string) => STATES.find((s) => s.code === code)!.name;
  const at = (value: number) => table.filter((r) => r.median === value).map((r) => nameOf(r.code));
  const higher = table.filter((r) => r.median > own).map((r) => r.median);
  const lower = table.filter((r) => r.median < own).map((r) => r.median);
  return { above: higher.length ? at(Math.min(...higher)) : [], below: lower.length ? at(Math.max(...lower)) : [] };
}
const isCostPairing = (p: Page, above: string, below: string) => {
  const sides = costSides(p);
  return [[above, below], [below, above]].some(([a, b]) => sides.above.includes(a!) && sides.below.includes(b!));
};

describe("r1-truth-TXT-05: the rate-group sentences claim only what the totals and neighbours show", () => {
  it("'totals do' is printed only for states whose total differs", () => {
    let seen = 0;
    const v = collect((p) => {
      const sentence = rateGroupSentences(p.ctx, p.label).find((s) => /rate cannot separate them, totals do/.test(s));
      if (!sentence) return [];
      seen++;
      const names = namesIn(sentence.match(/^(.+?) (?:has|have) the same /)![1]!);
      const own = ownMedian(p)!;
      return names.flatMap((name) =>
        seedRow(p.category, "moderate", nameToCode.get(name)!)!.median === own ? [`${name} has the same total ${usd(own)}`] : [],
      );
    });
    expect(seen).toBeGreaterThan(0);
    expect(v).toEqual([]);
  });

  it("a same-rate state with an identical total is reported as having it", () => {
    let seen = 0;
    const v = collect((p) => {
      const own = ownMedian(p)!;
      const sentence = rateGroupSentences(p.ctx, p.label).find((s) => /^.+? (?:has|have) the same \$[\d,]+:/.test(s));
      if (!sentence) return [];
      const names = namesIn(sentence.match(/^(.+?) (?:has|have) the same /)![1]!);
      const identical = names.filter((name) => seedRow(p.category, "moderate", nameToCode.get(name)!)!.median === own);
      if (identical.length === 0) return [];
      seen++;
      return sentence.includes(usd(own)) ? [] : [`identical total ${usd(own)} not stated: ${sentence}`];
    });
    expect(seen).toBeGreaterThan(0);
    expect(v).toEqual([]);
  });

  it("the cost neighbours are named only when they differ from the rate neighbours, and are the nearest states on each side", () => {
    let seen = 0;
    const v = collect((p) => {
      const sentence = rateGroupSentences(p.ctx, p.label).find((s) => /cost pairing| it sits between /.test(s));
      if (!sentence) return [];
      seen++;
      const m = sentence.match(/between (.+?) \(\$[\d,]+\) and (.+?) \(\$[\d,]+\); by .+? it sits between (.+?) and (.+?)\.$/);
      if (!m) return [`unrecognised: ${sentence}`];
      const sides = costSides(p);
      if (isCostPairing(p, m[1]!, m[2]!)) return [`rate neighbours ${m[1]} and ${m[2]} are the cost neighbours`];
      return sides.above.includes(m[3]!) && sides.below.includes(m[4]!) ? [] : [`${m[3]} and ${m[4]} are not the nearest states by cost`];
    });
    expect(seen).toBeGreaterThan(0);
    expect(v).toEqual([]);
  });

  it("the same pair is named as the cost pair when it is", () => {
    let paired = 0;
    const v = collect((p) => {
      const sentence = rateGroupSentences(p.ctx, p.label).find((s) => /an hour puts .+ between /.test(s));
      if (!sentence) return [];
      const m = sentence.match(/between (.+?) \(\$[\d,]+\) and (.+?) \(\$[\d,]+\)/)!;
      const same = isCostPairing(p, m[1]!, m[2]!);
      const saysSame = /the same two states that bracket it on/.test(sentence);
      if (saysSame) paired++;
      const sides = costSides(p);
      const wantsCostPair = !same && sides.above.length > 0 && sides.below.length > 0;
      return wantsCostPair === / it sits between /.test(sentence) && (same || !saysSame) ? [] : [`pairing claim wrong: ${sentence}`];
    });
    expect(paired).toBeGreaterThan(0);
    expect(v).toEqual([]);
  });
});

describe("r1-truth-TXT-06: a state ranked in one third of every table is not called non-uniform", () => {
  const standings = (p: Page) =>
    CATEGORIES.flatMap((c) => {
      const table = seedTable(c.slug, "moderate");
      const own = table.find((r) => r.code === p.code);
      if (!own) return [];
      const higher = table.filter((r) => r.median > own.median).length;
      const lower = table.filter((r) => r.median < own.median).length;
      return [{ rank: higher + 1, of: table.length, higher, lower }];
    });

  it("no 'does not rank uniformly' when every table puts the state in the same third", () => {
    let seen = 0;
    const v = collect((p) => {
      const s = standings(p);
      const allTop = s.every((r) => r.higher * 3 < r.of);
      const allBottom = s.every((r) => r.higher * 3 >= r.of && r.lower * 3 < r.of);
      if (!allTop && !allBottom) return [];
      seen++;
      const text = consistencySentence(p.ctx, p.label) ?? "";
      return /does not rank uniformly|-place spread/.test(text) ? [text] : [];
    });
    expect(seen).toBeGreaterThan(100);
    expect(v).toEqual([]);
  });

  it("the extremes are the lowest and highest position inside their own tables, and the spread is a share of the table", () => {
    const v = collect((p) => {
      const text = consistencySentence(p.ctx, p.label);
      if (!text) return [];
      const s = standings(p);
      const fractions = s.map((r) => r.rank / r.of);
      const stated = [...text.matchAll(/(\d+)(?:st|nd|rd|th) of (\d+)/g)].map((m) => Number(m[1]) / Number(m[2]));
      const out: string[] = [];
      if (/-place spread/.test(text)) out.push("rank numbers from tables of different sizes are subtracted");
      if (Math.abs(stated[0]! - Math.min(...fractions)) > 1e-9 || Math.abs(stated[1]! - Math.max(...fractions)) > 1e-9) {
        out.push(`extremes ${stated.join("/")} but relative extremes are ${Math.min(...fractions)}/${Math.max(...fractions)}`);
      }
      const share = text.match(/(\d+) percent of the table/);
      if (share && Number(share[1]) !== Math.round((Math.max(...fractions) - Math.min(...fractions)) * 100)) {
        out.push(`${share[0]} but relative spread is ${Math.round((Math.max(...fractions) - Math.min(...fractions)) * 100)}`);
      }
      return out;
    });
    expect(v).toEqual([]);
  });
});

describe("r1-truth-TXT-07/08/09: tier-trajectory claims agree with the tier tables", () => {
  const tierRanks = (p: Page) =>
    (["simple", "moderate", "complex"] as const).map((tier) => {
      const table = seedTable(p.category, tier);
      return strictRank(table, table.find((r) => r.code === p.code)!.median);
    });
  const complexityAnswer = (p: Page) =>
    buildStateFaq(p.ctx, p.label).find((e) => /vary by complexity/.test(e.question))?.answer ?? "";

  it("FAQ: no complexity answer says the premium is concentrated in straightforward matters", () => {
    let seen = 0;
    const v = collect((p) => {
      const text = complexityAnswer(p);
      if (text) seen++;
      return /concentrated in straightforward matters/.test(text) ? [text] : [];
    });
    expect(seen).toBeGreaterThan(0);
    expect(v).toEqual([]);
  });

  it("trajectory: no page calls the simple tier 'expensive to start' or 'ordinary', the gaps to the midpoints are printed instead", () => {
    let seen = 0;
    const v = collect((p) => {
      const text = trajectorySentence(p.ctx) ?? "";
      if (/, a net difference of \d+ places? between the simple and complex tiers\. Against the tier midpoints/.test(text)) seen++;
      return /expensive to start|comparatively ordinary|already sits at or below/.test(text) ? [text] : [];
    });
    expect(seen).toBeGreaterThan(0);
    expect(v).toEqual([]);
  });

  it("no sentence says the rank 'barely moves' or holds a 'similar position at every tier': the three ranks and their spread are printed", () => {
    let seen = 0;
    const v = collect((p) => {
      const text = `${trajectorySentence(p.ctx) ?? ""} ${complexityAnswer(p)}`;
      const ranks = tierRanks(p);
      if (Math.max(...ranks) - Math.min(...ranks) <= 3) seen++;
      return /barely moves|similar position|roughly the same relative position/.test(text) ? [text] : [];
    });
    expect(seen).toBeGreaterThan(0);
    expect(v).toEqual([]);
  });
});

describe("r1-truth-TXT-10: the simple-tier step sentence states each hour count with its own rate", () => {
  it("no '(N) more, at the moderate tier's own rate', and the hours at their rates add up to the dollar step", () => {
    let seen = 0;
    const v = collect((p) => {
      const body = calculationBlocks(p.ctx, p.label).find((b) => b.lead === "Simple tier.")?.body ?? "";
      if (!/step to the moderate tier/.test(body)) return [];
      seen++;
      const m = body.match(/The (\$[\d,]+) step to the moderate tier takes the implied hours from (\d+) at (\$[\d,]+) to (\d+) at (\$[\d,]+)\./);
      if (/\d+ more, at the moderate tier's own/.test(body)) return ["step paired with an hour gap and the moderate rate"];
      if (!m) return [`step sentence has an unexpected form: ${body}`];
      const [step, h1, r1, h2, r2] = [money(m[1]!), Number(m[2]), money(m[3]!), Number(m[4]), money(m[5]!)];
      return Math.abs(h2 * r2 - h1 * r1 - step) <= (r1 + r2) / 2 + 1 ? [] : [`${h2}x${r2} - ${h1}x${r1} != ${step}`];
    });
    expect(seen).toBeGreaterThan(200);
    expect(v).toEqual([]);
  });
});

describe("r1-truth-TXT-13: the pro se divorce answer does not reduce the cost to two items", () => {
  const answer = CATEGORIES.find((c) => c.slug === "divorce")!.faqTemplates!.find((f) => /pro se/.test(f.questionTemplate))!.answerTemplate;

  it("says the attorney fee drops out and the other fees still apply", () => {
    expect(answer).not.toMatch(/reduces the cost to/);
    expect(answer).toMatch(/non-attorney charges[^.]*still apply/);
  });
});
