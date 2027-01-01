import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { Section } from "@/components/shared/section";
import { formatDate } from "@/lib/content-dates";
import type { FactGroup, OfficialFact } from "@/lib/services/official-facts-service";
import { datedAmount } from "@/lib/utils/dated-amount";
import { FOCUS_RING } from "@/lib/utils/styles";

const LONGEST_AMOUNT = 24;

/** The figure of a fact where it fits at the end of a line; a longer one stands in the sentence only. */
export const lineAmount = (fact: OfficialFact): string | null =>
  fact.amount && fact.amount.length <= LONGEST_AMOUNT ? datedAmount(fact) : null;

export function FactSources({ fact }: { fact: OfficialFact }) {
  return (
    <span className="mt-1 block text-sm text-slate-600 [overflow-wrap:anywhere]">
      Source: <FactSourceLinks sources={fact.sources.map(({ label, url }) => ({ citation: label, url }))} />. Read{" "}
      {formatDate(fact.checkedOn, "day")}.
    </span>
  );
}

export function FactDetail({ fact, note }: { fact: OfficialFact; note?: string }) {
  return (
    <>
      <span className="block max-w-read text-base text-slate-700">{fact.summary}</span>{" "}
      {note && <span className="block max-w-read text-base text-slate-700">{note}</span>}
      {note && " "}
      {fact.upcoming && (
        <span className="mt-1 block max-w-read text-base text-slate-900">
          <span className="font-semibold">From {formatDate(fact.upcoming.date, "day")}:</span> {fact.upcoming.change}
        </span>
      )}
      {fact.exceptions.length > 0 && (
        <details className="group">
          <summary
            className={`flex min-h-11 w-fit cursor-pointer items-center gap-1 rounded-sm text-sm font-medium text-teal-700 underline underline-offset-2 hover:text-teal-800 ${FOCUS_RING}`}
          >
            When it is different
            <ChevronDown className="size-3.5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="mb-2 max-w-read list-disc space-y-1 pl-5 text-base text-slate-700">
            {fact.exceptions.map((exception) => (
              <li key={exception}>{exception}</li>
            ))}
          </ul>
        </details>
      )}
      {" "}
      <FactSources fact={fact} />
    </>
  );
}

export function factRow(fact: OfficialFact, own = false): FeeScheduleRow {
  return {
    id: fact.place ? undefined : fact.id,
    name: fact.place ? `${fact.label}, ${fact.place}` : fact.label,
    amount: lineAmount(fact),
    detail: <FactDetail fact={fact} />,
    figure: own && fact.state !== "US" ? `${fact.matter}/${fact.id}` : undefined,
  };
}

/** Official figures under one heading, each with its source and the day it was read. `own` marks the state's own for the built-page scan. */
export function FactGroupSection({ group, own = false, before, after }: { group: FactGroup; own?: boolean; before?: string; after?: ReactNode }) {
  return (
    <Section id={group.id} heading={group.heading}>
      {before && <p className="mb-3 max-w-read text-base text-slate-700">{before}</p>}
      <FeeSchedule caption={group.heading} rows={group.facts.map((fact) => factRow(fact, own))} className="max-w-4xl" />
      {after}
    </Section>
  );
}
