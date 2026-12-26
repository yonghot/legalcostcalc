import Link from "next/link";
import { Outside, rowsOf } from "@/components/calculator/answer-panel";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { hoursText, money, totalOf, type Answer } from "@/lib/calculator-answer";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import { RATE_CREDIT } from "@/lib/constants/costs";
import { STATE_MAP } from "@/lib/constants/states";
import { lowerKeepAcronyms, proseState } from "@/lib/utils/format";
import { STANDALONE_LINK } from "@/lib/utils/styles";
import { timeCost } from "@/lib/utils/time-cost";

const nameOf = (answer: Answer) => STATE_MAP.get(answer.stateCode)?.name ?? answer.stateCode;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Which side comes to more, in words. A filing fee that only one side has is left out of the difference. */
export function differenceLine(first: Answer, second: Answer): string {
  const [a, b] = [proseState(nameOf(first)), proseState(nameOf(second))];
  const whole = Boolean(first.fee) === Boolean(second.fee);
  const amount = (side: Answer) => (whole ? totalOf(side) : timeCost(side.hours, side.rate).lawyer);
  const gap = Math.round((amount(second) - amount(first)) * 100) / 100;
  const [more, less] = gap > 0 ? [b, a] : [a, b];
  const what = whole ? "the total" : "the lawyer's time";
  const line = gap === 0 ? `${capital(what)} is the same in ${a} and ${b}.` : `${capital(what)} is ${money(Math.abs(gap))} more in ${more} than in ${less}.`;
  return whole ? line : `${line} Filing fees are left out of this difference: one of the two states has no single amount.`;
}

export function CompareResult({ sides }: { sides: readonly [Answer, Answer] }) {
  const [first, second] = sides;
  const matter = CATEGORY_MAP.get(first.category)?.displayName ?? first.category;

  return (
    <section data-visit-section="answer" data-visit-answer="compare" className="mt-8 rounded-md bg-teal-50 p-3 sm:p-6">
      <h2 className="sr-only">{`${matter}: ${nameOf(first)} and ${nameOf(second)}`}</h2>
      <p className="text-base text-slate-700">
        {`Your numbers: ${lowerKeepAcronyms(matter)}, ${hoursText(first.hours)} of a lawyer's time`}
      </p>
      <p className="mt-2 text-base font-semibold text-slate-900">{differenceLine(first, second)}</p>
      <div className="mt-4 grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {sides.map((side) => {
          const slug = STATE_MAP.get(side.stateCode)?.slug;
          return (
            <div key={side.stateCode} className="min-w-0">
              <h3 className="text-base font-semibold text-slate-900">
                {slug ? (
                  <Link href={`/${slug}/${side.category}-cost`} className={STANDALONE_LINK}>
                    {nameOf(side)}
                  </Link>
                ) : (
                  nameOf(side)
                )}
              </h3>
              <p className="text-4xl font-bold tabular-nums text-teal-700">{money(totalOf(side))}</p>
              <FeeSchedule caption={`What the total in ${proseState(nameOf(side))} is made of`} rows={rowsOf(side)} className="mt-2" />
              {side.fee && (
                <p className="mt-1 text-sm text-slate-600 [overflow-wrap:anywhere]">
                  Source of the filing fee: <Outside url={side.fee.source.url} label={side.fee.source.label} />
                </p>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-4 max-w-note text-sm text-slate-700">
        The hourly rates are each state&apos;s average over all kinds of legal work (
        <Outside url={RATE_CREDIT.url} label={RATE_CREDIT.label} />
        ). Service of papers, experts, copies and other costs are not in the totals.
      </p>
    </section>
  );
}
