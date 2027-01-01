import Link from "next/link";
import type { ReactNode } from "react";
import { RateCredit } from "@/components/seo/rate-credit";
import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { courtFeeRange } from "@/lib/services/divorce-court-facts-service";
import { NATIONAL_LAWYER_RATE } from "@/lib/services/lawyer-rate-service";
import { agreedDivorceCost, chapter13Cost, chapter7Cost, type NationalCost } from "@/lib/services/national-cost-service";
import { postedFees, readDays } from "@/lib/services/posted-fees-service";
import { formatCurrency } from "@/lib/utils/format";
import { TEXT_LINK } from "@/lib/utils/styles";

interface WayProps {
  name: string;
  before?: string;
  figure: string;
  after?: string;
  rows?: readonly FeeScheduleRow[];
  children: ReactNode;
}

function Way({ name, before, figure, after, rows, children }: WayProps) {
  return (
    <div className="min-w-0">
      <h2 className="text-lg font-semibold text-slate-900">{name}</h2>
      <p className="font-bold text-teal-700">
        {before && <span className="text-xl">{before} </span>}
        <span className="text-5xl tabular-nums">{figure}</span>
        {after && <span className="text-xl"> {after}</span>}
      </p>
      {rows && <FeeSchedule caption={`What ${figure} is made of`} rows={rows} className="mt-2" />}
      <p className="mt-2 text-base text-slate-900">{children}</p>
    </div>
  );
}

const middleHalf = ({ low, high }: NationalCost["posted"]): string => `${formatCurrency(low)} to ${formatCurrency(high)}`;

const parts = ({ court, posted }: NationalCost, courtName: string): FeeScheduleRow[] => [
  { name: courtName, amount: formatCurrency(court) },
  { name: `Lawyer: middle of ${posted.firms} posted flat fees`, amount: formatCurrency(posted.middle) },
];

function BankruptcyAnswer() {
  const [seven, thirteen] = [chapter7Cost(), chapter13Cost()];
  return (
    <>
      <Way name="Chapter 7 with a lawyer" before="about" figure={formatCurrency(seven.total)} rows={parts(seven, "Court fee")}>
        The middle half of these firms ask {middleHalf(seven.posted)}.
      </Way>
      <Way name="Chapter 13 with a lawyer" before="about" figure={formatCurrency(thirteen.total)} rows={parts(thirteen, "Court fee")}>
        The middle half of these firms ask {middleHalf(thirteen.posted)}. Part of it can be paid through the repayment plan.
      </Way>
    </>
  );
}

function DivorceAnswer() {
  const agreed = agreedDivorceCost();
  const children = postedFees("divorce-uncontested-kids")!;
  const court = courtFeeRange();
  return (
    <>
      <Way name="You both agree, with a lawyer" before="about" figure={formatCurrency(agreed.total)} rows={parts(agreed, "Court fee, the middle")}>
        The middle half of these firms ask {middleHalf(agreed.posted)}, or {middleHalf(children)}{" "}
        with minor children. The court&apos;s fee runs from {formatCurrency(court.low)} to {formatCurrency(court.high)}.
      </Way>
      <Way name="You do not agree" figure={formatCurrency(NATIONAL_LAWYER_RATE)} after="an hour">
        Each lawyer bills the hours the dispute takes, and the court&apos;s fee comes on top. This is the average over all kinds
        of legal work (<RateCredit />).{" "}
        <Link href="/" className={TEXT_LINK}>
          Use your state&apos;s rate and your hours
        </Link>
      </Way>
    </>
  );
}

const ANSWERS: Readonly<Record<string, () => ReactNode>> = { bankruptcy: BankruptcyAnswer, divorce: DivorceAnswer };

const ALSO: Readonly<Record<string, string>> = {
  bankruptcy: "Two courses that the law requires cost extra. ",
  divorce: "Without a lawyer, the court's fee and small charges such as serving the papers are left. ",
};

/** What the matter costs across the country: the court's fee and what law firms post. Null where no fees were read. */
export function HubAnswer({ slug }: { slug: string }) {
  const Answer = ANSWERS[slug];
  if (!Answer) return null;
  return (
    <div data-visit-section="cost" className="mt-6 rounded-md bg-teal-50 p-3 sm:p-6">
      <div className="grid gap-8 md:grid-cols-2 md:gap-10">
        <Answer />
      </div>
      <p className="mt-6 max-w-read text-sm text-slate-700">
        {ALSO[slug]}Firms that post their prices may not be typical of all firms. Prices read {readDays()}.{" "}
        <a href="#posted-prices" className={TEXT_LINK}>
          How they were read
        </a>
      </p>
    </div>
  );
}
