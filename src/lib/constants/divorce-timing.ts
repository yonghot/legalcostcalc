import type { DivorceFactSource } from "@/lib/services/divorce-court-facts-service";

interface DivorceTiming {
  /** Replaces the national month ranges where state law rules them out. */
  minimum?: string;
  /** With a minimum, a sentence of the answer paragraph; without one, what the assumed duration leaves out. */
  answer: string;
  note: string;
  caveat: string;
  faq: string;
  sources: readonly DivorceFactSource[];
  checkedOn: string;
}

const NATIONAL = "Durations are a national assumption, the same in every state.";

const TIMING: Readonly<Record<string, DivorceTiming>> = {
  CA: {
    minimum: "At least 6 months and 1 day",
    answer:
      "California sets a minimum wait of six months and one day; from January 1, 2027, a judge may shorten it for good cause.",
    note:
      "California’s minimum is six months and one day from service, a response or a joint petition. From January 1, 2027, a judge may shorten or waive it for good cause once all issues are settled.",
    caveat:
      "Set by California law at every complexity level. From January 1, 2027, a judge may shorten or waive it for good cause once all issues are settled.",
    faq:
      "California law sets a minimum: the earliest a divorce can be final is six months and one day after the other spouse was served or first took part in the case, or after a joint petition was filed. From January 1, 2027, a judge may shorten or waive that wait, but only after finding good cause and only when the spouses have resolved all material issues.",
    sources: [
      {
        citation: "California Judicial Council form FL-107-INFO",
        url: "https://courts.ca.gov/sites/default/files/courts/default/2024-11/fl107info.pdf",
      },
      {
        citation: "form FL-700-INFO (joint petition)",
        url: "https://courts.ca.gov/system/files/2025-12/fl700info.pdf",
      },
      {
        citation: "Judicial Council summary of 2026 legislation, AB 1875",
        url: "https://courts.ca.gov/system/files/file/2026-summary-court-related-legislation.pdf",
      },
    ],
    checkedOn: "2026-12-23",
  },
  SC: {
    answer: "a national assumption that leaves out the year apart a no-fault divorce requires",
    note:
      "South Carolina’s no-fault ground requires the spouses to have lived separate and apart for one year, and the ranges do not include that year. On fault grounds other than desertion, no divorce is granted until three months after filing.",
    caveat: "It does not include the year of living apart that a no-fault divorce requires in South Carolina.",
    faq:
      "South Carolina’s no-fault ground requires the spouses to have lived separate and apart for one year. The month ranges and the monthly figures above do not include that year. On fault grounds other than desertion, no divorce is granted until three months after filing.",
    sources: [
      {
        citation: "S.C. Code 20-3-10 and 20-3-80",
        url: "https://www.scstatehouse.gov/code/t20c003.php",
      },
    ],
    checkedOn: "2026-12-23",
  },
};

export function divorceTiming(stateCode: string, categorySlug: string): DivorceTiming | null {
  return categorySlug === "divorce" ? (TIMING[stateCode] ?? null) : null;
}

export function legalMinimumDuration(stateCode: string, categorySlug: string): string | null {
  return divorceTiming(stateCode, categorySlug)?.minimum ?? null;
}

export function durationNote(stateCode: string, categorySlug: string): string {
  if (categorySlug !== "divorce") return NATIONAL;
  const timing = TIMING[stateCode];
  if (timing?.minimum) return timing.note;
  return `${NATIONAL} ${
    timing?.note ??
    "They leave out any waiting period or time living apart that state law requires before a divorce is final."
  }`;
}

export function durationCaveat(stateCode: string, categorySlug: string): string | null {
  if (categorySlug !== "divorce") return null;
  return (
    TIMING[stateCode]?.caveat ??
    "It leaves out any waiting period or time living apart that state law requires."
  );
}

export function durationFaqCaveat(stateCode: string, categorySlug: string): string {
  if (categorySlug !== "divorce") return "";
  return ` ${
    TIMING[stateCode]?.faq ??
    "The month ranges leave out any waiting period or time living apart that state law requires before a divorce is final."
  }`;
}
