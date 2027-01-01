import Link from "next/link";
import type { ReactNode } from "react";
import { RateCredit } from "@/components/seo/rate-credit";
import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { courtFeeRange, jointFee } from "@/lib/services/divorce-court-facts-service";
import { NATIONAL_LAWYER_RATE } from "@/lib/services/lawyer-rate-service";
import { agreedDivorceCost, chapter13Cost, chapter7Cost, type NationalCost } from "@/lib/services/national-cost-service";
import { postedFees, readDays, trustHolds } from "@/lib/services/posted-fees-service";
import { firstDuiFines } from "@/lib/seo/hub-figures";
import type { PostedFees, PostedKind } from "@/lib/types/posted-fees";
import { formatCurrency } from "@/lib/utils/format";
import { TEXT_LINK } from "@/lib/utils/styles";

interface WayProps {
  name: string;
  before?: string;
  figure: string;
  after?: string;
  rows?: readonly FeeScheduleRow[];
  children: ReactNode;
  /** Prices of more than the figure covers, under the words. */
  more?: { caption: string; rows: readonly FeeScheduleRow[] };
}

function Way({ name, before, figure, after, rows, children, more }: WayProps) {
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
      {more && <FeeSchedule caption={more.caption} rows={more.rows} className="mt-2" />}
    </div>
  );
}

const middleHalf = ({ low, high }: PostedFees): string => `${formatCurrency(low)} to ${formatCurrency(high)}`;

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
      <Way name="You both agree, with a lawyer" before="about" figure={formatCurrency(agreed.total)} rows={parts(agreed, "Court fee: middle of the state fees we read")}>
        {`Without minor children: the middle half of these firms ask ${middleHalf(agreed.posted)}. With minor children, the middle half of ${children.firms} firms ask ${middleHalf(children)}. When one spouse files alone, the court's filing fee is ${formatCurrency(court.low)} to ${formatCurrency(court.high)}. Filing together can cost more: ${jointFee("CA")} in most California counties.`}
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

function DuiAnswer() {
  const first = postedFees("dui-first")!;
  const fines = firstDuiFines();
  return (
    <>
      <Way name="A lawyer for a first DUI" before="about" figure={formatCurrency(first.middle)}>
        {`The middle of ${first.firms} posted flat fees; the middle half of these firms ask ${middleHalf(first)}. By the hour, lawyers charge ${formatCurrency(NATIONAL_LAWYER_RATE)} on average over all kinds of legal work`}{" "}
        (<RateCredit />).
      </Way>
      <Way name="The fine for a first conviction" before="up to" figure={formatCurrency(fines.middle)}>
        {`The most the law allows in ${fines.atMiddle} of the ${fines.read} places we read (${fines.read - 1} states and D.C.), with no injury and no high alcohol reading. Elsewhere it is ${formatCurrency(fines.low)} to ${formatCurrency(fines.high)}. Surcharges, added state fines, court costs, classes, license fees and an ignition interlock (a breath tester wired to the car) can come on top.`}
      </Way>
    </>
  );
}

const packageRow = (name: string, kind: PostedKind): FeeScheduleRow => {
  const fees = postedFees(kind)!;
  return {
    name,
    amount: formatCurrency(fees.middle),
    detail: `${fees.firms} firms in ${fees.states} states; the middle half ask ${middleHalf(fees)}`,
  };
};

function WillAnswer() {
  const [will, trust] = [postedFees("will")!, postedFees("trust")!];
  const holds = trustHolds();
  return (
    <>
      <Way
        name="A will"
        before="about"
        figure={formatCurrency(will.middle)}
        more={{
          caption: "A will with other papers",
          rows: [
            packageRow("With powers of attorney and health care papers", "will-package"),
            packageRow("The same for a couple", "will-package-couple"),
          ],
        }}
      >
        {`The will alone, for one person: the middle of ${will.firms} posted flat fees. The middle half of these firms ask ${middleHalf(will)}.`}
      </Way>
      <Way
        name="A living trust"
        before="about"
        figure={formatCurrency(trust.middle)}
        more={{ caption: "A living trust for two", rows: [packageRow("For a couple", "trust-couple")] }}
      >
        {`For one person: the middle of ${trust.firms} posted package prices. The middle half of these firms ask ${middleHalf(trust)}. ${holds.will} of the ${holds.firms} name a will as part of the package, ${holds.powers} powers of attorney and ${holds.deed} a deed for the home.`}
      </Way>
    </>
  );
}

const ANSWERS: Readonly<Record<string, () => ReactNode>> = {
  bankruptcy: BankruptcyAnswer,
  divorce: DivorceAnswer,
  dui: DuiAnswer,
  "estate-planning": WillAnswer,
};

const ALSO: Readonly<Record<string, string>> = {
  bankruptcy: "Two courses that the law requires, credit counseling before filing and debtor education after it, cost extra. ",
  divorce: "Without a lawyer, the court's fee is left, plus other charges such as serving the papers. ",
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
