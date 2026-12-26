import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { Section } from "@/components/shared/section";
import { formatDate } from "@/lib/content-dates";
import { FAMILY_SIZES, waiverIncomeLine, waiverIncomePlace, waiverIncomeStep } from "@/lib/constants/chapter7-waiver";
import { bankruptcyCourtFees } from "@/lib/seo/pair-text";

const READ_ON = "2026-12-25";
const COURTS = "https://www.uscourts.gov/court-programs";
const SOURCES = [
  { citation: "Chapter 7 basics", url: `${COURTS}/bankruptcy/bankruptcy-basics/chapter-7-bankruptcy-basics` },
  { citation: "Chapter 13 basics", url: `${COURTS}/bankruptcy/bankruptcy-basics/chapter-13-bankruptcy-basics` },
  { citation: "the two courses", url: `${COURTS}/bankruptcy/credit-counseling-and-debtor-education-courses` },
  { citation: "bankruptcy court fees", url: `${COURTS}/fees/bankruptcy-court-miscellaneous-fee-schedule` },
];

const UNPAID_FEES = {
  readOn: "2026-12-27",
  source: { citation: "U.S. Trustee memo on unpaid Chapter 7 lawyer fees", url: "https://www.justice.gov/ust/ust-regions-r07/file/ch7_unpaid_attyfees.pdf/dl" },
};

const WAIVER_READ_ON = "2026-12-26";
const WAIVER_SOURCES = [
  { citation: "the 2026 income table", url: "https://www.uscourts.gov/sites/default/files/document/poverty-guidelines.pdf" },
  { citation: "Form 103B, the application and the court's order", url: "https://www.uscourts.gov/sites/default/files/form_b103b.pdf" },
  { citation: "the courts' waiver procedures", url: "https://www.uscourts.gov/sites/default/files/vol04_ch08.pdf" },
  { citation: "Schedule I", url: "https://www.uscourts.gov/sites/default/files/form_b106i.pdf" },
  {
    citation: "28 U.S.C. 1930",
    url: "https://www.govinfo.gov/content/pkg/USCODE-2023-title28/html/USCODE-2023-title28-partV-chap123-sec1930.htm",
  },
  { citation: "11 U.S.C. 111", url: "https://www.govinfo.gov/content/pkg/USCODE-2023-title11/html/USCODE-2023-title11-chap1-sec111.htm" },
];

const toCents = (amount: number) => amount.toLocaleString("en-US", { style: "currency", currency: "USD" });


export function BankruptcyTiming({ stateCode }: { stateCode: string }) {
  const fees = bankruptcyCourtFees(stateCode);
  // No official figure for either course fee: the two lines carry none.
  const rows: FeeScheduleRow[] = [
    { name: "Before filing: credit counseling course" },
    { name: "With the filing: court fee for Chapter 7", amount: fees.chapter7 },
    { name: "With the filing: court fee for Chapter 13", amount: fees.chapter13 },
    { name: "After filing: debtor education course" },
  ];

  return (
    <>
      <Section id="when-costs-come-up" heading="When each cost comes up">
        <FeeSchedule caption="Courses and court fees in the order they come up" rows={rows} className="max-w-read" />
        <div className="mt-4 max-w-read space-y-4 text-base text-slate-700">
          <p>
            With the court&apos;s permission, the court fee can be paid in up to four installments, the last one no later than 120
            days after filing. The court can extend that to 180 days.
          </p>
          <p>
            In Chapter 7, a lawyer&apos;s fee for work before filing is normally paid before the case is filed, because a balance
            still unpaid at filing is generally wiped out by the case. Work done after filing can be charged separately.
          </p>
          <p>
            In Chapter 13, lawyer fees can be split into an upfront part and amounts paid through the repayment plan. How much
            of the lawyer&apos;s fee is due before filing depends on the fee agreement. We have no figure for it.
          </p>
        </div>
        <p className="mt-3 max-w-note text-sm text-slate-600">
          {`From the United States Courts, read ${formatDate(READ_ON, "day")}: `}
          <FactSourceLinks sources={SOURCES} />. Chapter 7 lawyer fees, read {formatDate(UNPAID_FEES.readOn, "day")}:{" "}
          <FactSourceLinks sources={[UNPAID_FEES.source]} />.
        </p>
      </Section>
      <Section id="chapter-7-waiver" heading="When a court can waive the Chapter 7 fee">
        <div className="max-w-read space-y-4 text-base text-slate-700">
          <p>
            {`A court may waive the ${fees.chapter7} fee if a family's monthly income is less than 150% of the poverty line for its size and the fee cannot be paid in installments. Income under the line does not settle it: the court decides. The rule covers Chapter 7 cases, not Chapter 13.`}
          </p>
          <FeeSchedule
            caption={`Monthly income line for the waiver, ${waiverIncomePlace(stateCode)}, 2026`}
            showCaption
            rows={[
              ...FAMILY_SIZES.map((size) => ({
                name: size === 1 ? "1 person" : `${size} people`,
                amount: toCents(waiverIncomeLine(stateCode, size)),
              })),
              { name: "Each person more", amount: toCents(waiverIncomeStep(stateCode)) },
            ]}
          />
          <dl className="space-y-4">
            <div>
              <dt className="font-semibold text-slate-900">What counts as income</dt>
              <dd className="mt-1">
                More than pay from a job. The courts use the combined monthly income on Schedule I, the income form filed with the case. It
                adds take-home pay, amounts such as Social Security, unemployment, support and pensions, and regular help with household
                expenses from other people. Food stamps and housing subsidies are left out.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">Who counts as family</dt>
              <dd className="mt-1">
                The person filing, a spouse and dependents. A spouse who lives with the person filing counts, income included, even when only
                one of them files. A spouse who is separated and not filing is left out of both.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">What else the court looks at</dt>
              <dd className="mt-1">
                The application also asks about expenses, cash, bank accounts, a home, vehicles and other property, and why the fee cannot be
                paid within 120 days.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">If a lawyer has already been paid</dt>
              <dd className="mt-1">
                That does not rule out a waiver, but a waiver does not cover the lawyer&apos;s fee. It does not cover the two courses either.
                Their providers must serve people whether or not they can pay.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">If the court says no</dt>
              <dd className="mt-1">
                Its order can set installments. Until the court fee is paid in full, the person filing may not pay a lawyer anything more for
                the case and does not get a discharge, the order that cancels debts. A missed payment can get the case dismissed. A court can
                also take a waiver back if the case later shows that it was not warranted.
              </dd>
            </div>
          </dl>
          <p>
            {`The lines come from the 2026 federal poverty guidelines and change with them. The 2027 guidelines were not out on ${formatDate(WAIVER_READ_ON, "day")}. New ones come out early each year, so check the current United States Courts table before filing.`}
          </p>
        </div>
        <p className="mt-3 max-w-note text-sm text-slate-600">
          {`From the United States Courts and federal law, read ${formatDate(WAIVER_READ_ON, "day")}: `}
          <FactSourceLinks sources={WAIVER_SOURCES} />.
        </p>
      </Section>
    </>
  );
}
