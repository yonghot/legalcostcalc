// src/app/how-legal-fees-work/content.ts
// U-02 (부속U §4/§5) — original editorial guide content. INFORMATIONAL ONLY:
// explains how attorney fee structures and fee-regulation rules work in
// general; makes no recommendation, prediction, or claim about any specific
// case. Every fact below is grounded in a source in GUIDE_SOURCES, last checked
// via live web search on 2026-07-18 (GUIDE_UPDATED is the last content change, not a
// source check) — no invented numbers,
// dates, or citations. Volatile figures (average hourly rate, state-specific
// dollar/percentage thresholds) are framed as "verify at {official source}"
// rather than stated as permanent facts — see GUIDE_VERIFY_NOTES.
//
// Modeled on LaunchCostCalc's /how-to-start-an-llc guide (commit 2746a0a) per
// 부속U §4 U-02: numbered GuideSection prose, a sourced GUIDE_FACTS "at a
// glance" block, and a GUIDE_SOURCES citation list rendered on the page.

import { LAWYER_RATE_SOURCE, NATIONAL_LAWYER_RATE } from "@/lib/services/lawyer-rate-service";

export interface GuideSection {
  id: string;
  /** Its entry in the contents list, in a visitor's words. */
  contents?: string;
  heading: string;
  /** Paragraphs are parted by a blank line. */
  prose: string;
  bullets?: string[];
}
export interface GuideFact {
  fact: string;
  detail: string;
  sourceUrl: string;
}
export interface GuideSource {
  name: string;
  url: string;
}

/** Date this page content last changed (its facts were last checked against the sources below on 2026-07-18). */
export const GUIDE_UPDATED = "2027-01-02";

export const GUIDE_LEAD =
  "Lawyers charge by the hour, a flat fee, a share of the settlement or a retainer, so what a case costs depends on which one applies.";

export const GUIDE_DESCRIPTION =
  `Legal fees: by the hour, flat, a share of the settlement or a retainer. US lawyers average $${NATIONAL_LAWYER_RATE} an hour (Clio). Not legal advice.`;

export const GUIDE_FACTS: GuideFact[] = [
  {
    fact: "Lawyers charge in four ways: by the hour, a flat fee, a share of the settlement, or a retainer",
    detail:
      "A share of the settlement is also called a contingency fee. A retainer is money paid ahead, from which hourly work is billed.",
    sourceUrl:
      "https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_5_fees/comment_on_rule_1_5/",
  },
  {
    fact: "The American Bar Association's model rule says a fee must be \"reasonable\"; each state sets its own rule",
    detail:
      "ABA Model Rule 1.5 lists eight non-exclusive factors — time and skill required, case difficulty, customary local rates, amount at stake, and whether the fee is fixed or contingent, among others — rather than a fixed dollar cap.",
    sourceUrl:
      "https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_5_fees/",
  },
  {
    fact: "Contingency fee agreements must be in writing and state the exact percentage",
    detail:
      "Model Rule 1.5(c) requires a signed writing stating the percentage at each stage, how case expenses are deducted, and a written accounting once the matter concludes.",
    sourceUrl:
      "https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_5_fees/comment_on_rule_1_5/",
  },
  {
    fact: "Under the ABA model rule, money paid upfront (a retainer) goes into a separate client trust account until it is earned",
    detail:
      "Model Rule 1.15 requires advance fees to be deposited into a trust account and withdrawn only as work is billed. States can differ: California lets a flat fee paid ahead go into the lawyer's own account after written disclosure.",
    sourceUrl:
      "https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_15_safekeeping_property/",
  },
  {
    fact: "California generally requires a written fee agreement when the client's total cost is expected to exceed $1,000",
    detail:
      "Business & Professions Code §6148 sets the rule, and a contract that breaks it is voidable at the client's option. There are exceptions, including when the client is a corporation and in emergencies.",
    sourceUrl: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?sectionNum=6148.&lawCode=BPC",
  },
  {
    fact: "California caps the contingency fee in medical-malpractice cases at 25% (pre-filing) or 33% (post-filing)",
    detail:
      "Business & Professions Code §6146, as revised by AB 35 effective January 1, 2023, replaced the state's older sliding-scale formula with this two-tier cap, taken on the sum recovered after case costs. A court may approve a higher fee for good cause if the case reaches trial or arbitration.",
    sourceUrl: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?sectionNum=6146.&lawCode=BPC",
  },
  {
    fact: "New York uses a five-tier sliding scale to cap medical-malpractice contingency fees",
    detail:
      "Judiciary Law §474-a sets, on the sum recovered after case expenses, 30% of the first $250,000, 25% of the next $250,000, 20% of the next $500,000, 15% of the next $250,000, and 10% of anything above $1,250,000 — so the effective percentage falls as the recovery grows.",
    sourceUrl: "https://www.nysenate.gov/legislation/laws/JUD/474-A",
  },
  {
    fact: "ABA Model Rule 1.2(c) permits a lawyer to handle just part of a case (\"limited-scope\" or \"unbundled\" representation)",
    detail:
      "It does so when the limitation is reasonable and the client gives informed consent. A narrow task can be billed as a flat fee.",
    sourceUrl:
      "https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_2_scope_of_representation_allocation_of_authority_between_client_lawyer/",
  },
];

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: "why-costs-differ",
    contents: "Why two similar cases can cost different amounts",
    heading:
      "What \"legal fees\" actually means — and why two similar cases can cost wildly different amounts",
    prose:
      "When people ask how much a lawyer costs, they're really asking two separate questions: how the fee is structured (hourly, flat, contingency, or some mix) and how much the case will end up costing once that structure meets the actual work involved. The same divorce or personal injury claim can produce very different bills depending on which billing model applies and how much of the underlying work stays predictable versus unfolds unpredictably once it's in front of a court. Each state sets its own rules on lawyer fees and can add statutes on top. This guide describes the American Bar Association's Model Rules, written as a pattern for the states; a state's own wording can differ, as California's does on which fees are not allowed. This page walks through each fee structure, the rules governing how fees are set and disclosed, where cost typically comes from inside a legal matter, and how to read a fee agreement — it does not say what a case will cost.",
    bullets: [
      "This is general information about how legal fees work, not legal advice. No fee structure is inherently better or worse — the right one depends on the type of matter.",
      "Fee rules and dollar/percentage thresholds vary by state. California and New York are used below as concrete, sourced examples of real regulation, not as a national standard.",
      "For a specific case, consult a licensed attorney in the relevant state and get the fee agreement in writing before work begins.",
    ],
  },
  {
    id: "hourly-billing",
    contents: "Hourly, flat and contingency fees",
    heading: "Hourly billing: paying for time, not for outcome",
    prose:
      "Under hourly billing, the client pays for the actual time an attorney (and often support staff, at a lower rate) spends on the matter, tracked and billed as the work is done. It fits work whose amount is hard to predict in advance, such as a contested divorce, a criminal case that might go to trial, or any dispute where the number of hearings and negotiation rounds depends on how the other side behaves. Hourly rates differ by the kind of work and by place. Because the total bill is a function of hours worked rather than a number fixed at the outset, a lawyer may ask for a retainer, a deposit paid ahead that is drawn down as work is billed. The core trade-off is that hourly billing is the most transparent about what the lawyer is actually doing with the time, and the least predictable about the final number, since additional hearings or slower negotiations show up directly on the invoice.",
  },
  {
    id: "flat-fees",
    heading: "Flat fees: one price for a defined piece of work",
    prose:
      "A flat fee sets a single price for a clearly defined scope of work, regardless of how many hours the attorney ultimately spends completing it. It works best when the task is repeatable enough that the attorney can reasonably estimate the labor in advance — drafting a will, preparing an uncontested divorce petition, handling a real estate closing, or defending a first-time misdemeanor expected to end in a plea. Because the price doesn't move once complications appear, a flat-fee agreement needs to define the scope and say what happens, such as hourly billing for the additional work, if the matter turns out to be more complex than assumed, such as a will becoming a contested probate or a routine charge picking up aggravating factors. From the client's side, a flat fee trades some flexibility for cost certainty: it is easy to compare across attorneys and budget for, but it is harder to offer for open-ended litigation, where nobody can know in advance how many court appearances a matter will require.",
  },
  {
    id: "contingency-fees",
    heading: "Contingency fees: the lawyer is paid only if you recover money",
    prose:
      "In a contingency fee arrangement, the attorney's fee is a percentage of whatever the client ultimately recovers through settlement, arbitration, or a court judgment — and if there is no recovery, the attorney gets no fee, though the agreement can still have the client pay case expenses. It is used in personal injury and similar claims, since it lets a client with a valid claim but no cash on hand pursue it, and it aligns the attorney's incentive with maximizing the recovery. Under Model Rule 1.5(c), a contingency fee agreement must be in writing, signed by the client, and must state the exact percentage, how case expenses (filing fees, expert witnesses, deposition costs) are handled, and whether those expenses are deducted before or after the percentage is applied — a detail that materially changes what the client keeps. Model Rule 1.5(c) also has the writing state the percentage that applies in the event of settlement, trial or appeal. Model Rule 1.5(d) bars a contingent fee for defending a criminal case, and one in a family matter that depends on getting a divorce or on the amount of support or property settlement.",
  },
  {
    id: "retainers",
    contents: "Where an upfront payment goes",
    heading: "Retainers and trust accounts: where an upfront payment actually goes",
    prose:
      "We have no figure for a typical upfront payment. The amount is set in the fee agreement.\n\n" +
      "A retainer is an upfront payment a client makes before hourly work begins, meant to fund the early stages of a matter rather than serve as the attorney's fee itself. Under Model Rule 1.15, the attorney must deposit that advance payment into a separate client trust account and can withdraw from it only as fees are actually earned or expenses actually incurred — the money remains the client's until it is billed against. States can differ. In California a flat fee paid ahead may go into the lawyer's own account if the lawyer tells the client in writing of the right to have it held in trust and to a refund of what is not earned, and above $1,000 the client signs. Unearned money is still refunded. Most of these accounts are IOLTA (Interest on Lawyers' Trust Accounts) accounts, which pool many clients' short-term or small balances into one interest-bearing account and route the pooled interest to state legal-aid programs, since an individual balance is usually too small or held too briefly to earn meaningful interest on its own.\n\n" +
      "A retainer agreement should specify the deposit amount, how it will be billed against over time, and when and how the client is expected to replenish it once it runs low.",
  },
  {
    id: "reasonable-fee",
    heading:
      "What makes a fee \"reasonable\"? Inside ABA Model Rule 1.5",
    prose:
      "ABA Model Rule 1.5 prohibits a lawyer from charging or collecting an unreasonable fee. Rather than setting a specific dollar cap, the rule lists factors regulators and courts weigh when a fee is disputed: the time, labor, and skill the work actually required; the difficulty and novelty of the legal questions; whether taking the case precluded other work; the fee customarily charged for similar services in that locality; the amount at stake and the result obtained; any time pressure imposed by the client or circumstances; the length of the attorney-client relationship; the attorney's experience and reputation; and whether the fee is fixed or contingent. No single factor controls, and the rule states explicitly that not every factor is relevant in every matter — it is a multi-factor reasonableness test, not a formula. A state can word the limit differently: California's Rule 1.5 bars a fee that is \"unconscionable or illegal\". The model rule also requires that the scope of representation and the basis of the fee be communicated to the client, preferably in writing, before or within a reasonable time after the representation begins — the disclosure obligation covered in state-specific detail in the next section.",
  },
  {
    id: "written-agreement",
    contents: "What has to be in writing",
    heading: "The written fee agreement: what the law requires you to get in writing",
    prose:
      "Beyond the general Model Rule 1.5 disclosure requirement, many states impose specific, mandatory writing rules once a matter crosses a certain size or fee type. California is a concrete, sourced example: Business & Professions Code §6148 generally requires a written fee contract whenever the total expected cost — including attorney fees — is reasonably foreseeable to exceed $1,000, and that contract must state the basis of compensation (hourly rate, flat fee, or other), the general scope of services, and each party's responsibilities; skipping this requirement makes the agreement voidable at the client's option. There are exceptions, including when the client is a corporation, in emergencies and when the client waives the rule in writing. Contingency fee agreements face an even stricter writing requirement under Model Rule 1.5(c) — the percentage, expense handling, and a post-case written accounting are all required elements, not optional disclosures.",
  },
  {
    id: "capped-percentages",
    heading: "Why some states cap the lawyer's percentage in certain contingency cases",
    prose:
      "While contingency percentages are generally negotiable, a number of states place statutory limits on the percentage an attorney may charge specifically in medical malpractice cases. California's cap, revised by AB 35 effective January 1, 2023, limits the contingency fee to 25% of the recovery for cases that settle before a lawsuit or arbitration demand is filed, and 33% for cases resolved after a complaint or arbitration demand is filed, with a court able to approve a higher fee for good cause if the case proceeds to trial or arbitration. New York uses a five-tier sliding scale instead of a flat percentage: 30% of the first $250,000 recovered, 25% of the next $250,000, 20% of the next $500,000, 15% of the next $250,000, and 10% of any amount above $1,250,000 — so the attorney's effective percentage on a large recovery ends up lower than on a small one. In both states the percentage is taken on what is left after case costs. The fee is limited on some other claims too: claims against the federal government (20% if settled with the agency, 25% after a lawsuit), Social Security disability fee agreements (25% of past-due benefits, up to a dollar limit) and, in California, workers' compensation, where a judge must approve the fee. Some states limit other injury fees or require court approval, so the applicable state's statute is the source to check.",
  },
  {
    id: "limited-scope",
    contents: "Paying for part of a case",
    heading: "Limited-scope representation: paying for part of a case, not all of it",
    prose:
      "In \"limited scope\" or \"unbundled\" representation a lawyer handles one specific, defined task within a legal matter — reviewing a document, appearing at a single hearing, drafting one filing — rather than taking on the entire case from start to finish. Under Model Rule 1.2(c), this arrangement is allowed when the limitation is reasonable under the circumstances and the client gives informed consent, which the fee agreement itself can record. A narrow, defined task can be billed as a flat fee, which can make legal help reachable for a person who does not need or cannot pay for full representation. The trade-off is that a client handling an unbundled matter remains responsible for every part of the case the attorney wasn't hired to cover, so understanding exactly what is — and isn't — included in the engagement is the central thing a limited-scope agreement needs to make clear.",
  },
  {
    id: "hourly-rates",
    contents: "Why the hourly rate differs by state",
    heading: "Why the hourly rate differs by state",
    prose:
      "Average hourly rates differ by place and by kind of work, and the two move separately. The one average named at the top of this page covers lawyers in all kinds of legal work across the United States; it is not the rate of divorce or criminal lawyers, and not a quote for any matter. Each state page on this site shows the average for that one state. Rate alone does not decide the total: a lower rate over more hours can cost more than a higher rate over fewer, so the calculator multiplies the hours you enter by the state's rate.",
  },
  {
    id: "fees-by-matter",
    heading: "How fee structure tends to track the type of legal matter",
    prose:
      "Fee structure isn't assigned randomly — it tends to follow from how predictable the work is and whether the matter produces a monetary recovery to take a percentage of. Matters that resolve into a cash settlement or award, most notably personal injury claims, are the classic contingency-fee setting, since the client may have no funds to pay hourly upfront and the attorney's incentive is naturally aligned with the size of the recovery. Matters that produce a defined document or a single predictable proceeding — an uncontested divorce, a simple will, a standard real estate closing, a first-time misdemeanor expected to end in a plea — can be billed as a flat fee. Matters where the number of court appearances and the other side's conduct can't be known in advance — contested divorce, felony criminal defense, a probate that turns into a will contest, or litigation generally — tend to suit hourly billing, sometimes starting as a flat-fee phase that converts to hourly once the matter becomes contested. These are general patterns rather than fixed rules; the specific fee an individual attorney offers for a given matter is set case by case.",
  },
  {
    id: "fee-disputes",
    contents: "If you think you were overcharged",
    heading: "If you think you were overcharged: fee disputes and fee arbitration",
    prose:
      "When a client disputes a bill, many states offer — and some require lawyers to notify clients of — a fee-dispute or fee-arbitration program run through the state or a local bar association, as an alternative to litigating over the bill in court. California's Mandatory Fee Arbitration Act is a well-documented example: before a lawyer can sue a client to collect unpaid fees, the lawyer must give the client written notice of the right to arbitrate the dispute through the State Bar or a local bar association's program; the client then has 30 days to request arbitration, and if they do, the lawyer is required to participate. The arbitration itself is informal and confidential, decided by a neutral arbitrator or a three-arbitrator panel for larger disputes, and is generally faster and less expensive than litigating the same dispute in court. Programs, deadlines, and whether arbitration is binding vary by state — the structure described here is California's specific process, illustrating the kind of forum many states provide rather than a nationwide standard — so the state or local bar association where a matter is pending is the source to check for the exact procedure available.",
  },
  {
    id: "before-you-sign",
    heading: "Before you sign: what a fee agreement should make clear",
    prose:
      "Whatever fee structure applies, professional-conduct rules and state law point to the same handful of items a written fee agreement is expected to address: which fee structure applies (hourly, flat, contingency, or a hybrid) and the actual rate or percentage; what is and isn't included in the scope of work, and what happens if the matter becomes more complex than expected; how expenses separate from the fee itself — filing fees, expert costs, deposition costs — are handled and who pays them; for a retainer, the deposit amount and how it will be billed against and replenished; and for a contingency fee, the exact percentage at each stage and how it is calculated against the recovery. None of this is a checklist for negotiating a better deal. Which of these terms must be in writing depends on the kind of fee and the state; under the model rule, a contingency fee agreement has to be. A signed, dated copy of the agreement — not a verbal understanding — is what a fee-arbitration panel or court looks to if a disagreement arises later.",
  },
];

export const GUIDE_SOURCES: GuideSource[] = [
  {
    name: "American Bar Association — Model Rule 1.5: Fees",
    url: "https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_5_fees/",
  },
  {
    name: "American Bar Association — Model Rule 1.5: Fees (Comment)",
    url: "https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_5_fees/comment_on_rule_1_5/",
  },
  {
    name: "American Bar Association — Model Rule 1.15: Safekeeping Property (IOLTA)",
    url: "https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_15_safekeeping_property/",
  },
  {
    name: "American Bar Association — Model Rule 1.2: Scope of Representation (limited scope, 1.2(c))",
    url: "https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_2_scope_of_representation_allocation_of_authority_between_client_lawyer/",
  },
  {
    name: "The State Bar of California — Mandatory Fee Arbitration Program & Resources",
    url: "https://www.calbar.ca.gov/legal-professionals/legal-resource-center/mandatory-fee-arbitration-program-resources",
  },
  {
    name: "California Business & Professions Code §6148 (written fee agreement threshold)",
    url: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?sectionNum=6148.&lawCode=BPC",
  },
  {
    name: "California Business & Professions Code §6146 (MICRA contingency fee limits, post-AB 35)",
    url: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?sectionNum=6146.&lawCode=BPC",
  },
  {
    name: "New York Judiciary Law §474-a (medical malpractice contingency fee schedule)",
    url: "https://www.nysenate.gov/legislation/laws/JUD/474-A",
  },
  { name: "28 U.S.C. 2678 (fees on claims against the United States)", url: "https://uscode.house.gov/us/usc/t28/s2678/" },
  { name: "42 U.S.C. 406 (Social Security representation fees)", url: "https://uscode.house.gov/us/usc/t42/s406/" },
  {
    name: "California Division of Workers' Compensation — guidebook for injured workers, attorneys",
    url: "https://www.dir.ca.gov/injuredworkerguidebook/FAQsAttorney.pdf",
  },
  {
    name: "The State Bar of California — Rules of Professional Conduct (Rule 1.5, fees)",
    url: "https://www.calbar.ca.gov/Portals/0/documents/rules/Rules-of-Professional-Conduct.pdf",
  },
  {
    name: "The State Bar of California — Rule of Professional Conduct 1.15",
    url: "https://www.calbar.ca.gov/Portals/0/documents/rules/Rule_1.15.pdf",
  },
  {
    name: "The State Bar of California — sample written fee agreement instructions (exceptions to §6148)",
    url: "https://www.calbar.ca.gov/sites/default/files/portals/0/documents/mfa/2015/2015_SampleWrittenFeeAgreementInstructions-070115_r.pdf",
  },
  {
    name: `Clio — average lawyer hourly rates by state (${LAWYER_RATE_SOURCE.updated})`,
    url: LAWYER_RATE_SOURCE.url,
  },
  {
    name: "U.S. Courts — Guide to Judiciary Policy, Vol. 7A, compensation of appointed counsel",
    url: "https://www.uscourts.gov/rules-policies/judiciary-policies/cja-guidelines/chapter-2-ss-230-compensation-and-expenses",
  },
  {
    name: "U.S. Attorney's Office for the District of Columbia — Fitzpatrick Matrix",
    url: "https://www.justice.gov/usao-dc/media/1395096/dl",
  },
];

/**
 * Volatile items called out for verification — rendered as a callout on the
 * page (mirrors LaunchCostCalc's BOI-status callout pattern) and kept here
 * as the documented rationale for the "verify at {official source}" framing.
 * Never state these as permanent facts; their source check dates from 2026-07-18.
 */
export const GUIDE_VERIFY_NOTES: string[] = [
  `The average hourly rate on this page is Clio's figure of ${LAWYER_RATE_SOURCE.updated} and changes when Clio updates it.`,
  "California's medical-malpractice contingency cap (25% pre-filing / 33% post-filing) reflects AB 35, effective January 1, 2023, which replaced an older sliding-scale formula. Confirm no further amendment at leginfo.legislature.ca.gov (Business & Professions Code §6146) before relying on it.",
  "New York's sliding-scale percentages (Judiciary Law §474-a) and California's $1,000 written-agreement threshold (Business & Professions Code §6148) are statutory dollar/percentage figures subject to legislative amendment — verify the current text at nysenate.gov / leginfo.legislature.ca.gov before relying on exact numbers.",
  "Contingency-fee caps and fee-arbitration procedures on this page use California and New York as concrete, sourced examples. The rule in any other state may differ or may not exist — check that state's bar association or statutes directly.",
];
