import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { STATE_MAP } from "@/lib/constants/states";
import { formatDate } from "@/lib/content-dates";
import { isIndexable } from "@/lib/index-policy";
import { SMALL_ESTATES, SMALL_ESTATES_READ_ON } from "@/lib/services/small-estate-service";
import type { SmallEstateRule } from "@/lib/types/small-estate";
import { FOCUS_RING, TEXT_LINK } from "@/lib/utils/styles";

const HEADS = ["State and route", "Limit", "Wait", "House or land", "With a will", "Court and fee", "Official form"] as const;
const WIDTHS = ["lg:w-[19%]", "lg:w-[17%]", "lg:w-[15%]", "lg:w-[11%]", "lg:w-[9%]", "lg:w-[16%]", "lg:w-[13%]"] as const;
const KIND = { holder: "No court", filed: "Filed with a court or clerk", court: "Short court case" } as const;
const WILL = { either: "Yes", none: "No", ask: "Not confirmed", unnamed: "Not named in the law" } as const;
const NO_FEE = "None: nothing is filed";

/** The state's page about wills where the site lists one, else its line on the state's own page. */
function pageOf(rule: SmallEstateRule): string {
  const { slug } = STATE_MAP.get(rule.state)!;
  if (isIndexable(rule.state, "estate-planning")) return `/${slug}/estate-planning-cost`;
  return rule.confirmed ? `/${slug}#small-estate-limit` : `/${slug}`;
}

function Cell({ at, children }: { at: number; children: ReactNode }) {
  return (
    <td role="cell" className="flex gap-3 py-1 lg:table-cell lg:pb-1 lg:pr-4 lg:pt-3 lg:align-top">
      <span className="w-24 shrink-0 text-sm leading-6 text-slate-600 lg:hidden">{HEADS[at]}</span>{" "}
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere] lg:block">{children}</span>
    </td>
  );
}

function CourtAndFee({ rule }: { rule: SmallEstateRule }) {
  if (!rule.kind) return "Not confirmed";
  if (rule.kind === "holder" && rule.fee === NO_FEE) return "No court, no fee";
  return (
    <>
      {KIND[rule.kind]}{" "}
      <span className="block text-sm leading-6 text-slate-600">{rule.fee ? `Fee: ${rule.fee}`.replace("Fee: By", "Fee by") : "Fee not confirmed"}</span>
    </>
  );
}

function Details({ rule }: { rule: SmallEstateRule }) {
  const lines: [string, ReactNode][] = [
    ["What counts", rule.counts],
    ["House or land", rule.houseText],
    ["Will", rule.willText],
    ["Also", rule.also],
    ["Where it goes", rule.goes],
    ["Other ways", rule.other.map(({ text }) => text).join(" ")],
    [
      "Sources",
      <>
        <FactSourceLinks sources={rule.sources.map(({ name, url }) => ({ citation: name, url }))} />
        {rule.checkedOn === SMALL_ESTATES_READ_ON ? "." : `. Read ${formatDate(rule.checkedOn, "day")}.`}
      </>,
    ],
  ];
  return (
    <details className="group">
      <summary
        className={`flex min-h-11 w-fit cursor-pointer items-center gap-1 rounded-sm text-sm font-medium text-teal-700 underline underline-offset-2 hover:text-teal-800 ${FOCUS_RING}`}
      >
        What counts, conditions and sources
        <ChevronDown className="size-3.5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <dl className="mb-3 max-w-read space-y-2 text-base text-slate-700">
        {lines.map(([name, text]) =>
          text ? (
            <div key={name} className="flex gap-3">
              <dt className="w-24 shrink-0 text-sm leading-6 text-slate-600">{name}</dt>
              <dd className="min-w-0 flex-1 [overflow-wrap:anywhere]">{text}</dd>
            </div>
          ) : null,
        )}
      </dl>
    </details>
  );
}

/** Below lg each state is a block: its name and route, then every column under its own label. */
export function SmallEstateTable({ caption }: { caption: string }) {
  return (
    <table role="table" className="block w-full text-base text-slate-900 lg:table lg:table-fixed">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className="hidden lg:table-header-group">
        <tr role="row" className="border-b border-slate-300">
          {HEADS.map((head, i) => (
            <th key={head} role="columnheader" scope="col" className={`py-3 pr-4 text-left align-bottom text-sm font-semibold text-slate-700 ${WIDTHS[i]}`}>
              {head}
            </th>
          ))}
        </tr>
      </thead>
      {SMALL_ESTATES.map((rule) => {
        const state = STATE_MAP.get(rule.state)!;
        return (
          <tbody key={rule.state} id={state.slug} role="rowgroup" className="block scroll-mt-20 border-b border-slate-200 pt-3 lg:table-row-group">
            <tr role="row" className="block lg:table-row">
              <th role="rowheader" scope="row" className="block text-left font-normal lg:table-cell lg:pr-4 lg:pt-3 lg:align-top">
                <Link href={pageOf(rule)} className={`inline-flex min-h-11 items-center font-semibold lg:min-h-6 ${TEXT_LINK}`}>
                  {state.name}
                </Link>{" "}
                <span className="block pb-1 text-sm leading-6 text-slate-600">{rule.route}</span>
              </th>
              <Cell at={1}>{rule.limitText}</Cell>
              <Cell at={2}>{rule.waitText}</Cell>
              <Cell at={3}>{rule.houseShort}</Cell>
              <Cell at={4}>{WILL[rule.will]}</Cell>
              <Cell at={5}>
                <CourtAndFee rule={rule} />
              </Cell>
              <Cell at={6}>
                {rule.form ? (
                  <a href={rule.form.url} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                    {rule.form.name}
                  </a>
                ) : (
                  "None found"
                )}
              </Cell>
            </tr>
            <tr role="row" className="block lg:table-row">
              <td role="cell" colSpan={HEADS.length} className="block lg:table-cell">
                <Details rule={rule} />
              </td>
            </tr>
          </tbody>
        );
      })}
    </table>
  );
}
