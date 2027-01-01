import { filingFeeSentences } from "@/lib/services/divorce-court-facts-service";
import { getFacts, type FactKey } from "@/lib/services/official-facts-service";
import { getLawyerRate, LAWYER_RATE_SOURCE } from "@/lib/services/lawyer-rate-service";
import type { CategoryInfo, FaqLink } from "@/lib/types/category";
import type { StateInfo } from "@/lib/types/state";
import { datedAmount } from "@/lib/utils/dated-amount";
import { aOrAn, fillState, formatCurrency, proseState } from "@/lib/utils/format";

export interface FaqEntry {
  question: string;
  answer: string;
  link?: FaqLink;
}

const FILING: Readonly<Record<string, { what: string; keys: readonly FactKey[] }>> = {
  divorce: { what: "for divorce", keys: ["divorce/filing-fee"] },
  bankruptcy: { what: "for bankruptcy", keys: ["bankruptcy/filing-fee-chapter-7", "bankruptcy/filing-fee-chapter-13"] },
  "personal-injury": { what: "an injury lawsuit", keys: ["personal-injury/court-filing-fee"] },
  immigration: {
    what: "immigration forms",
    keys: ["immigration/uscis-fee-i130", "immigration/uscis-fee-i485", "immigration/uscis-fee-n400"],
  },
};

/** The questions of one matter in one state: what the official figures and the rate answer, then the matter's own. */
export function buildPairFaq(category: CategoryInfo, state: StateInfo): FaqEntry[] {
  const where = proseState(state.name);
  const entries: FaqEntry[] = [];

  const filing = FILING[category.slug];
  const fees =
    category.slug === "divorce"
      ? getFacts(state.code, "divorce/filing-fee").length > 0
        ? filingFeeSentences(state.code)
        : []
      : (filing?.keys ?? [])
          .flatMap((key) => getFacts(state.code, key))
          .flatMap((fact) => (fact.amount ? [`${fact.place ? `${fact.label}, ${fact.place}` : fact.label}: ${datedAmount(fact)}.`] : []));
  if (filing && fees.length > 0) {
    entries.push({ question: `What does it cost to file ${filing.what} in ${where}?`, answer: fees.join(" ") });
  }

  if (category.slug === "divorce") {
    const waiting = getFacts(state.code, "divorce/waiting-period");
    if (waiting.length > 0) {
      entries.push({
        question: `How long does a divorce take in ${where}?`,
        answer: waiting.map((fact) => fact.summary).join(" "),
      });
    }
  }

  if (category.slug === "personal-injury") {
    const limited = getFacts(state.code, "fees/contingency-limit").length > 0;
    entries.push({
      question: `What is the fee for an injury claim in ${where}?`,
      answer: `It is a share of any settlement or verdict, set in the agreement with the lawyer, within any legal limit. ${
        limited
          ? `The official rule on that share in ${where} is under "Limits on the lawyer's share".`
          : `We have no official limit on that share for ${where} here.`
      }`,
    });
  }

  const rate = getLawyerRate(state.code);
  if (rate && category.slug !== "personal-injury") {
    entries.push({
      question: `How much does ${aOrAn(category.lawyerLabel)} ${category.lawyerLabel} lawyer charge per hour in ${where}?`,
      answer: `Lawyers in ${where} charge ${formatCurrency(rate)} an hour on average, over all kinds of legal work. We have no average for ${category.lawyerLabel} lawyers alone.`,
      link: { href: LAWYER_RATE_SOURCE.url, label: `${LAWYER_RATE_SOURCE.name}, ${LAWYER_RATE_SOURCE.updated}` },
    });
  }

  return [
    ...entries,
    ...(category.faqTemplates ?? []).map((template) => ({
      question: fillState(template.questionTemplate, state.name),
      answer: fillState(template.answerTemplate, state.name),
      link: template.link,
    })),
  ];
}
