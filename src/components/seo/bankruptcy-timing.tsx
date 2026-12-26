import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { Section } from "@/components/shared/section";
import { formatDate } from "@/lib/content-dates";
import { splitFeeLine } from "@/lib/fee-lines";
import { FAMILY_SIZES, waiverIncomeLine, waiverIncomePlace, waiverIncomeStep } from "@/lib/constants/chapter7-waiver";

const READ_ON = "2026-12-25";
const COURTS = "https://www.uscourts.gov/court-programs";
const SOURCES = [
  { citation: "Chapter 7 basics", url: `${COURTS}/bankruptcy/bankruptcy-basics/chapter-7-bankruptcy-basics` },
  { citation: "Chapter 13 basics", url: `${COURTS}/bankruptcy/bankruptcy-basics/chapter-13-bankruptcy-basics` },
  { citation: "the two courses", url: `${COURTS}/bankruptcy/credit-counseling-and-debtor-education-courses` },
  { citation: "bankruptcy court fees", url: `${COURTS}/fees/bankruptcy-court-miscellaneous-fee-schedule` },
];

const WAIVER_READ_ON = "2026-12-26";
const WAIVER_SOURCES = [
  { citation: "the 2026 income table", url: "https://www.uscourts.gov/sites/default/files/document/poverty-guidelines.pdf" },
  { citation: "Form 103B, the waiver application", url: "https://www.uscourts.gov/sites/default/files/form_b103b.pdf" },
  {
    citation: "28 U.S.C. 1930",
    url: "https://www.govinfo.gov/content/pkg/USCODE-2023-title28/html/USCODE-2023-title28-partV-chap123-sec1930.htm",
  },
];

const toCents = (amount: number) => amount.toLocaleString("en-US", { style: "currency", currency: "USD" });

const STEPS: readonly { fee: string; name: string }[] = [
  { fee: "Credit counseling course", name: "Before filing: credit counseling course" },
  { fee: "Chapter 7 filing fee", name: "With the filing: court fee for Chapter 7" },
  { fee: "Chapter 13 filing fee", name: "With the filing: court fee for Chapter 13" },
  { fee: "Debtor education course", name: "After filing: debtor education course" },
];

export function BankruptcyTiming({ feeLines, stateCode }: { feeLines: readonly string[]; stateCode: string }) {
  const amounts = new Map(feeLines.map((line) => [splitFeeLine(line).name, splitFeeLine(line).amount]));
  const rows: FeeScheduleRow[] = STEPS.map(({ fee, name }) => ({ name, amount: amounts.get(fee) }));

  return (
    <>
      <Section id="when-costs-come-up" heading="When each cost comes up">
        <FeeSchedule caption="Courses and court fees in the order they come up" rows={rows} className="max-w-read" />
        <div className="mt-4 max-w-read space-y-4 text-base text-slate-700">
          <p>With the court&apos;s permission, the court fee can be paid in up to four installments.</p>
          <p>
            In Chapter 13, lawyer fees can be split into an upfront part and amounts paid through the repayment plan. How much
            of the lawyer&apos;s fee is due before filing depends on the fee agreement. We have no figure for it.
          </p>
        </div>
        <p className="mt-3 max-w-note text-sm text-slate-600">
          {`From the United States Courts, read ${formatDate(READ_ON, "day")}: `}
          <FactSourceLinks sources={SOURCES} />.
        </p>
      </Section>
      <Section id="chapter-7-waiver" heading="When a court can waive the Chapter 7 fee">
        <div className="max-w-read space-y-4 text-base text-slate-700">
          <p>
            {`A court may waive the ${amounts.get("Chapter 7 filing fee") ?? ""} fee if a family's average monthly take-home income is less than 150% of the poverty line for its size and the fee cannot be paid in installments. Income under the line does not settle it: the court decides. The rule covers Chapter 7 cases, not Chapter 13, and a waiver does not cover a lawyer's fee.`}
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
          <p>
            On the official form, a family is the person filing, a spouse and dependents. A spouse&apos;s income counts if the
            spouse lives with the person filing, even when only one of them files. Food stamps and housing subsidies are left out.
          </p>
          <p>
            {`The lines come from the 2026 federal poverty guidelines. The 2027 guidelines were not out on ${formatDate(WAIVER_READ_ON, "day")}. The court clerk can say which table applies on a filing date.`}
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
