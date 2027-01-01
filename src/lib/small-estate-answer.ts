import { money } from "@/lib/calculator-answer";
import { STATE_MAP } from "@/lib/constants/states";
import { formatDate } from "@/lib/content-dates";
import type { SmallEstateChoice } from "@/lib/types/small-estate";
import { proseState } from "@/lib/utils/format";
import type { EstateCheck, EstateEntries } from "@/lib/utils/small-estate";

export interface EstateAnswer {
  label: string;
  figure: string;
  /** A phrase, not an amount or a number of days. */
  words: boolean;
  notes: string[];
  rows: { name: string; text: string }[];
  /** What is left when this route is closed; null while it is open. */
  ways: string[] | null;
}

/** In one piece at the end of a line. */
const day = (iso: string) => formatDate(iso, "day").replaceAll(" ", "\u00a0");
const daysText = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

export const limitLine = (rule: SmallEstateChoice): string =>
  rule.confirmed
    ? `${rule.limit === null ? rule.limitText : `Limit: ${rule.limitText}`}. Wait: ${rule.waitText.replace(/^None\b/, "none").replace(/\.$/, "")}.`
    : "No limit confirmed on an official page.";

export function estateCaption(rule: SmallEstateChoice, { value, death, house, will, spouse }: EstateEntries): string {
  const parts = [
    proseState(STATE_MAP.get(rule.state)!.name),
    money(value),
    `a death on ${day(death)}`,
    house ? "a house or land" : "no house or land",
    will ? "a will" : "no will",
  ];
  if (rule.spouse && spouse) parts.push("the spouse's limit");
  return parts.join(", ");
}

function raisedNote({ since }: SmallEstateChoice): string {
  if (since!.text) return since!.text;
  const on = day(since!.day);
  return since!.was === null
    ? `This rule took effect on ${on}. The law read does not say what holds for an earlier death.`
    : `The limit was raised from ${money(since!.was)} on ${on}. The law read does not say which one holds for an earlier death.`;
}

export function estateAnswer(rule: SmallEstateChoice, check: EstateCheck): EstateAnswer {
  const { entries, verdict, limit, gap, free, period, lastKnown } = check;
  const place = proseState(STATE_MAP.get(rule.state)!.name);
  const limitRow = { name: "Limit", text: rule.limitText };
  const houseRow = entries.house || rule.house === "barred" ? [{ name: "House or land", text: [`${rule.houseShort}.`, rule.houseText].filter(Boolean).join(" ") }] : [];
  const ways = rule.other.filter(({ most }) => most === null || entries.value <= most).map(({ text }) => text);
  const closed = { rows: [limitRow], ways: [...ways, "Regular probate in the state's court."] };

  if (verdict === "house") {
    const both = rule.house !== "barred";
    return {
      label: `In ${place} this route is open`,
      figure: both ? "Not with both a will and a house" : "Only without a house or land",
      words: true,
      notes: rule.houseText ? [rule.houseText] : [],
      ...closed,
    };
  }
  if (verdict === "will") {
    return { label: `In ${place} this route is open`, figure: "Only without a will", words: true, notes: rule.willText ? [rule.willText] : [], ...closed };
  }
  if (verdict === "no-figure") {
    return {
      label: rule.confirmed ? "Limit for a death on that day" : `Limit in ${place}`,
      figure: "Not confirmed",
      words: true,
      notes: [
        rule.confirmed
          ? `The official page lists limits for deaths from ${day(period!.from!)} on. The local probate court can say what held before.`
          : "We could not open an official page with the current limit and wait. The local probate court can say.",
      ],
      ...closed,
    };
  }

  const notes: string[] = [];
  if (lastKnown) {
    notes.push(`The limit for a death in ${entries.death.slice(0, 4)} was not on the official page yet when we read it. It may be higher.`);
  }
  if (rule.noHouse !== null && entries.house) notes.push("Each of the two parts has its own limit.");
  const byLimit = lastKnown ? `the limit for a death in ${period!.to!.slice(0, 4)}` : "the limit";
  if (verdict === "over") {
    return { label: `Over ${byLimit} by`, figure: money(gap), words: false, notes, ...closed };
  }

  if (check.beforeChange) notes.push(raisedNote(rule));
  const wait = check.waitEnds
    ? `${rule.waitText}. It ${verdict === "waiting" ? "ends" : "ended"} on ${day(check.waitEnds)}.`
    : rule.waitText;
  const open = {
    notes,
    rows: [
      limitRow,
      { name: "Wait", text: wait },
      ...houseRow,
      ...(entries.will && rule.willText ? [{ name: "Will", text: rule.willText }] : []),
      ...(rule.also ? [{ name: "Also", text: rule.also }] : []),
      { name: "Where it goes", text: rule.goes ?? "Not confirmed" },
      { name: "Court fee", text: rule.fee ?? "Not confirmed" },
      ...(rule.form ? [] : [{ name: "Form", text: "No official one found. The place it goes to may have its own." }]),
    ],
    ways: null,
  };
  if (verdict === "waiting") {
    return check.daysLeft === 0
      ? { label: limit === null ? "The wait" : `Under ${byLimit}. The wait`, figure: "Ends today", words: true, ...open }
      : { label: limit === null ? "Still to wait" : `Under ${byLimit}. Still to wait`, figure: daysText(check.daysLeft), words: false, ...open };
  }
  if (limit === null) {
    return { label: free ? `For a death over ${rule.freeAfter} years ago` : `In ${place}`, figure: "No dollar limit", words: true, ...open };
  }
  return { label: gap ? `Under ${byLimit} by` : `At ${byLimit}, a difference of`, figure: money(gap), words: false, ...open };
}
