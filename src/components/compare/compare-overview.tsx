import Link from "next/link";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { UpdatedBadge } from "@/components/shared/updated-badge";
import { money } from "@/lib/calculator-answer";
import { CATEGORIES } from "@/lib/constants/categories";
import { MATTER_FACT_GROUPS } from "@/lib/constants/fact-groups";
import { getFamilyDate } from "@/lib/content-dates";
import { filingFees, type FilingFee } from "@/lib/services/official-facts-service";
import { TEXT_LINK } from "@/lib/utils/styles";

/** Fees set by federal law: the same in whichever state is picked. */
function SameEverywhere({ caption, fees }: { caption: string; fees: readonly FilingFee[] }) {
  return (
    <>
      <FeeSchedule caption={caption} showCaption rows={fees.map((fee) => ({ name: fee.label, amount: money(fee.amount), detail: fee.note }))} className="mt-3 max-w-note" />
      <ul className="mt-1 text-sm text-slate-600">
        {[...new Map(fees.map((fee) => [fee.source.url, fee.source])).values()].map((source) => (
          <li key={source.url}>
            Source:{" "}
            <a href={source.url} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
              {source.label}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

const headingsOf = (slug: string) =>
  (MATTER_FACT_GROUPS[slug] ?? []).map((group) => group.heading.replace(/ in \{state\}/, "")).join("; ");

export function CompareOverview() {
  return (
    <section aria-labelledby="compare-overview-heading" data-visit-section="overview" className="mt-16 text-base [&_p]:max-w-read [&_ul]:max-w-read">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="compare-overview-heading" className="text-2xl font-bold text-slate-900">
          What differs between two states
        </h2>
        <UpdatedBadge record={getFamilyDate("page:compare")} style="day" />
      </div>
      <p className="mt-3 text-slate-700">
        The comparison holds the hours the same, so two things can move the total: the average hourly rate of
        lawyers in each state and, for some matters, the fee paid to file. The rate is an average over all kinds
        of legal work. It is not the rate of one kind of lawyer, and a single lawyer may charge more or less.
      </p>
      <p className="mt-3 text-slate-700">
        A divorce filing fee is set in each state, and in some by county. Bankruptcy court fees and immigration
        form fees are federal, so picking another state changes only the lawyer&apos;s time. For the other
        matters no government fee is added.
      </p>
      <SameEverywhere caption="Bankruptcy court fees, the same in every state" fees={filingFees("US", "bankruptcy")} />
      <SameEverywhere caption="USCIS form fees, the same in every state" fees={filingFees("US", "immigration")} />

      <h3 className="mt-8 text-lg font-semibold text-slate-900">State rules to read beside the totals</h3>
      <p className="mt-2 text-slate-700">
        Two states can differ in more than money. Each page below sets out official figures and rules state by
        state, with the source and the day it was read.
      </p>
      <ul className="mt-3 space-y-2 text-slate-700">
        {CATEGORIES.map((category) => (
          <li key={category.slug}>
            <Link href={`/category/${category.slug}`} className={TEXT_LINK}>
              {category.displayName}
            </Link>
            : {headingsOf(category.slug)}.
          </li>
        ))}
      </ul>

      <h3 className="mt-8 text-lg font-semibold text-slate-900">What the totals leave out</h3>
      <p className="mt-2 text-slate-700">
        The same matter can take different hours from one case to the next. Service of papers, experts and copies
        are not in the totals. Personal injury is not compared here: it is worked out from the{" "}
        <Link href="/settlement-estimator" className={TEXT_LINK}>
          settlement
        </Link>
        . How fees are billed is explained in{" "}
        <Link href="/how-legal-fees-work" className={TEXT_LINK}>
          how legal fees work
        </Link>
        .
      </p>
    </section>
  );
}
