import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { Section } from "@/components/shared/section";
import { formatDate } from "@/lib/content-dates";
import { splitFeeLine } from "@/lib/fee-lines";

const READ_ON = "2026-12-25";
const COURTS = "https://www.uscourts.gov/court-programs";
const SOURCES = [
  { citation: "Chapter 7 basics", url: `${COURTS}/bankruptcy/bankruptcy-basics/chapter-7-bankruptcy-basics` },
  { citation: "Chapter 13 basics", url: `${COURTS}/bankruptcy/bankruptcy-basics/chapter-13-bankruptcy-basics` },
  { citation: "the two courses", url: `${COURTS}/bankruptcy/credit-counseling-and-debtor-education-courses` },
  { citation: "bankruptcy court fees", url: `${COURTS}/fees/bankruptcy-court-miscellaneous-fee-schedule` },
];

const STEPS: readonly { fee: string; name: string }[] = [
  { fee: "Credit counseling course", name: "Before filing: credit counseling course" },
  { fee: "Chapter 7 filing fee", name: "With the filing: court fee for Chapter 7" },
  { fee: "Chapter 13 filing fee", name: "With the filing: court fee for Chapter 13" },
  { fee: "Debtor education course", name: "After filing: debtor education course" },
];

export function BankruptcyTiming({ feeLines }: { feeLines: readonly string[] }) {
  const amounts = new Map(feeLines.map((line) => [splitFeeLine(line).name, splitFeeLine(line).amount]));
  const rows: FeeScheduleRow[] = STEPS.map(({ fee, name }) => ({ name, amount: amounts.get(fee) }));

  return (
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
  );
}
