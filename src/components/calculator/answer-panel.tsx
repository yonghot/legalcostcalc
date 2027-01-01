import Link from "next/link";
import { HoursCostTable } from "@/components/seo/hours-cost-table";
import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { amongPosted, hoursText, money, totalOf, type Answer } from "@/lib/calculator-answer";
import { answerCaption } from "@/lib/case-caption";
import { CATEGORY_MAP, driversHeading } from "@/lib/constants/categories";
import { RATE_CREDIT } from "@/lib/constants/costs";
import { STATE_MAP } from "@/lib/constants/states";
import { proseState } from "@/lib/utils/format";
import { STANDALONE_LINK, TEXT_LINK } from "@/lib/utils/styles";
import { timeCost } from "@/lib/utils/time-cost";
import { trackEvent } from "@/lib/analytics";

const LONGEST_NOTE = 24;

export function Outside({ url, label }: { url: string; label: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent("outbound_click", { link_domain: new URL(url).hostname, link_type: "citation" })}
      className={TEXT_LINK}
    >
      {label}
    </a>
  );
}

/** `example`: the fee is the middle of the posted ones, not one the visitor typed. */
export function rowsOf({ mode, hours, rate, quote, fee, feeNote, posted }: Answer, example = false): FeeScheduleRow[] {
  const rows: FeeScheduleRow[] = [
    mode === "quote"
      ? { name: example && posted ? `Lawyer: middle of ${posted.firms} posted flat fees` : "Flat-fee quote", amount: money(quote) }
      : { name: `Lawyer: ${hoursText(hours)} at ${money(rate)}`, amount: money(timeCost(hours, rate).lawyer) },
  ];
  if (fee) rows.push({ name: fee.label, amount: money(fee.amount), detail: fee.note });
  else if (feeNote) {
    const short = feeNote.length <= LONGEST_NOTE;
    rows.push({ name: "Court filing fee, not in the total", amount: short ? feeNote : null, detail: short ? undefined : feeNote });
  }
  return rows;
}

const totalLabel = ({ mode, fee }: Answer, example: boolean) => {
  if (mode === "quote" && !example) return fee ? "Quote and filing fee" : "The quote";
  if (fee) return "Lawyer and filing fee";
  return mode === "quote" ? "Lawyer's flat fee" : "Lawyer's time";
};

interface AnswerPanelProps {
  answer: Answer;
  kind: "example" | "pending" | "yours";
  /** Name the matter and state in the words above the number. */
  namePlace?: boolean;
  /** Where all posted fees are shown. */
  postedHref?: string;
}

/** The figure and what it is made of. It stands first on a phone, so nothing else is in it. */
export function AnswerPanel({ answer, kind, namePlace = false, postedHref }: AnswerPanelProps) {
  const { category, stateCode, mode, hours, rate, ownRate, quote } = answer;
  const state = proseState(STATE_MAP.get(stateCode)?.name ?? stateCode);
  const example = kind !== "yours";
  const posted = mode === "quote" ? answer.posted : null;

  return (
    <div className="rounded-md bg-teal-50 p-3 sm:p-6">
      <h2 className="sr-only">
        {CATEGORY_MAP.get(category)?.displayName ?? category}: {answer.fee ? "lawyer and filing fee" : "the lawyer's fee"} in {state}
      </h2>
      <p className="text-base text-slate-700">{answerCaption({ kind, mode, category, stateCode, namePlace, posted })}</p>
      <p className="mt-2 text-base font-semibold text-slate-900">{totalLabel(answer, example)}</p>
      <p
        data-visit-answer="cost_calculator"
        className={`text-5xl font-bold tabular-nums lg:text-6xl ${kind === "pending" ? "text-slate-600" : "text-teal-700"}`}
      >
        {money(totalOf(answer))}
      </p>
      <FeeSchedule caption="What the total is made of" rows={rowsOf(answer, example)} className="mt-2" />
      {posted && (
        <>
          <p className="mt-2 text-base text-slate-900">
            {example ? `The middle half of these firms ask ${money(posted.low)} to ${money(posted.high)}.` : amongPosted(quote, posted)}
          </p>
          <p className="mt-2 text-sm text-slate-600">
            {`Prices of ${posted.firms} firms in ${posted.states} states, not of ${state} alone, read ${posted.read}. Firms that post prices may not be typical.`}{" "}
            {postedHref && (
              <Link href={postedHref} className={TEXT_LINK}>
                See them all
              </Link>
            )}
          </p>
        </>
      )}
      {mode === "quote" && !posted && (
        <p className="mt-2 text-base text-slate-900">
          That quote equals about {hoursText(hours)} at {money(rate)} an hour, the average in {state}.
        </p>
      )}
      {!ownRate && !posted && (
        <p className="mt-2 text-sm text-slate-600">
          Average lawyer rate in {state}: {money(rate)} an hour (<Outside url={RATE_CREDIT.url} label={RATE_CREDIT.label} />)
        </p>
      )}
    </div>
  );
}

const ESTATE_FEE_NOTICE: Readonly<Record<string, string>> = {
  CA: "California sets the probate lawyer's fee by estate value, not by hours.",
  FL: "Florida has a probate fee schedule by estate value. Another fee can be agreed.",
  IA: "Iowa caps the estate lawyer's ordinary probate fee by estate value.",
  WY: "Wyoming sets the estate lawyer's ordinary probate fee by estate value.",
};

/** A right or a deadline the total does not show. */
function noticeFor({ category, stateCode, fee, feeNote }: Answer): string | null {
  if (category === "dui") return "A license hearing can have a deadline of only days. Check the notice the officer gave.";
  if (category === "divorce" && (fee || feeNote)) return "A court can waive the filing fee for a person who cannot pay.";
  if (category === "bankruptcy" && fee?.id === "filing-fee-chapter-7") return "A court may waive the Chapter 7 filing fee for a person with a low income who cannot pay it in installments.";
  if (category === "estate-planning") return ESTATE_FEE_NOTICE[stateCode] ?? null;
  return null;
}

const NOT_IN_TOTAL: Readonly<Record<string, string>> = {
  bankruptcy: "the two courses the law requires, copies and other costs",
  dui: "a fine, court costs, classes and license fees",
  "estate-planning": "court and recording fees, appraisals and other costs",
};

interface AnswerDetailsProps {
  answer: Answer;
  /** Where "what moves the hours" is answered: an id on this page, or the guide. */
  causesHref?: string;
  /** Where a bankruptcy page says what is paid before, with and after the filing. */
  timingHref?: string;
}

/** What the total leaves out, the same rate at other hours, the fee's source and where to read on. */
export function AnswerDetails({ answer, causesHref, timingHref }: AnswerDetailsProps) {
  const { category, mode, rate, fee, posted } = answer;
  // A DUI page says it in its lead already.
  const notice = category === "dui" && causesHref?.startsWith("#") ? null : noticeFor(answer);
  return (
    <div className="space-y-3">
      {notice && <p className="max-w-note text-base text-slate-900">{notice}</p>}
      <p className="max-w-note text-sm text-slate-700">
        {`Not in the total: ${NOT_IN_TOTAL[category] ?? `${fee ? "" : "government fees, "}service of papers, experts, copies and other costs`}.${category === "dui" && mode === "quote" ? " At some firms a trial costs extra." : ""}`}
      </p>
      {!(mode === "quote" && posted) && (
        <HoursCostTable rate={rate} caption={`The lawyer's time alone at ${money(rate)} an hour`} showCaption />
      )}
      {fee && (
        <p className="text-sm text-slate-600 [overflow-wrap:anywhere]">
          Source of the filing fee: <Outside url={fee.source.url} label={fee.source.label} />
        </p>
      )}
      <div className="flex flex-wrap gap-x-5">
        {timingHref && (
          <a href={timingHref} className={STANDALONE_LINK}>
            What is paid before filing
          </a>
        )}{" "}
        {causesHref?.startsWith("#") ? (
          <a href={causesHref} className={STANDALONE_LINK}>
            {driversHeading(category)}
          </a>
        ) : (
          causesHref && (
            <Link href={causesHref} className={STANDALONE_LINK}>
              Why two similar cases can cost different amounts
            </Link>
          )
        )}
      </div>
    </div>
  );
}
