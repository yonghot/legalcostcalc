import Link from "next/link";
import { HoursCostTable } from "@/components/seo/hours-cost-table";
import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { hoursText, money, totalOf, type Answer } from "@/lib/calculator-answer";
import { answerCaption } from "@/lib/case-caption";
import { CATEGORY_MAP } from "@/lib/constants/categories";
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

export function rowsOf({ mode, hours, rate, quote, fee, feeNote }: Answer): FeeScheduleRow[] {
  const rows: FeeScheduleRow[] = [
    mode === "quote"
      ? { name: "Flat-fee quote", amount: money(quote) }
      : { name: `Lawyer: ${hoursText(hours)} at ${money(rate)}`, amount: money(timeCost(hours, rate).lawyer) },
  ];
  if (fee) rows.push({ name: fee.label, amount: money(fee.amount), detail: fee.note });
  else if (feeNote) {
    const short = feeNote.length <= LONGEST_NOTE;
    rows.push({ name: "Court filing fee, not in the total", amount: short ? feeNote : null, detail: short ? undefined : feeNote });
  }
  return rows;
}

const totalLabel = ({ mode, fee }: Answer) => {
  if (mode === "quote") return fee ? "Quote and filing fee" : "The quote";
  return fee ? "Lawyer and filing fee" : "Lawyer's time";
};

interface AnswerPanelProps {
  answer: Answer;
  kind: "example" | "pending" | "yours";
  /** Name the matter and state in the words above the number. */
  namePlace?: boolean;
}

/** The figure and what it is made of. It stands first on a phone, so nothing else is in it. */
export function AnswerPanel({ answer, kind, namePlace = false }: AnswerPanelProps) {
  const { category, stateCode, mode, hours, rate, ownRate } = answer;
  const state = proseState(STATE_MAP.get(stateCode)?.name ?? stateCode);

  return (
    <div className="rounded-md bg-teal-50 p-3 sm:p-6">
      <h2 className="sr-only">
        {CATEGORY_MAP.get(category)?.displayName ?? category}: lawyer time and filing fee in {state}
      </h2>
      <p className="text-base text-slate-700">{answerCaption({ kind, mode, category, stateCode, namePlace })}</p>
      <p className="mt-2 text-base font-semibold text-slate-900">{totalLabel(answer)}</p>
      <p
        data-visit-answer="cost_calculator"
        className={`text-5xl font-bold tabular-nums lg:text-6xl ${kind === "pending" ? "text-slate-600" : "text-teal-700"}`}
      >
        {money(totalOf(answer))}
      </p>
      <FeeSchedule caption="What the total is made of" rows={rowsOf(answer)} className="mt-2" />
      {mode === "quote" && (
        <p className="mt-2 text-base text-slate-900">
          That quote equals about {hoursText(hours)} at {money(rate)} an hour, the average in {state}.
        </p>
      )}
      {!ownRate && (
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

interface AnswerDetailsProps {
  answer: Answer;
  /** Where "what moves the hours" is answered: an id on this page, or the guide. */
  causesHref?: string;
  /** Where a bankruptcy page says what is paid before, with and after the filing. */
  timingHref?: string;
}

/** What the total leaves out, the same rate at other hours, the fee's source and where to read on. */
export function AnswerDetails({ answer, causesHref, timingHref }: AnswerDetailsProps) {
  const { category, rate, fee } = answer;
  // A DUI page says it in its lead already.
  const notice = category === "dui" && causesHref?.startsWith("#") ? null : noticeFor(answer);
  return (
    <div className="space-y-3">
      {notice && <p className="max-w-note text-base text-slate-900">{notice}</p>}
      <p className="max-w-note text-sm text-slate-700">
        Not in the total: {fee ? "" : "government fees, "}service of papers, experts, copies and other costs.
      </p>
      <HoursCostTable rate={rate} caption={`The lawyer's time alone at ${money(rate)} an hour`} showCaption />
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
            What moves the hours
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
