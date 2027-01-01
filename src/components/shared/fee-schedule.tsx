import { Fragment, useId, type ReactNode } from "react";
import Link from "next/link";
import { FOCUS_RING } from "@/lib/utils/styles";

/** "$50 - $100" and "33% – 40%" as one kind of range. */
export const rangeText = (amount: string): string => amount.replace(/(\d%?) ?[-–] ?(?=\$?\d)/g, "$1–");

const LEADER = "mb-1.5 min-w-0 flex-1 border-b-2 border-dotted border-slate-300";

export interface FeeScheduleRow {
  id?: string;
  name: string;
  amount?: string | null;
  /** The second line, under the name. */
  detail?: ReactNode;
  href?: string;
  chosen?: boolean;
  /** Printed as data-own-figure; scripts/scan-built-html.mjs counts these. */
  figure?: string;
  /** One per entry of `columns`: a column from 768px, part of the second line on phones. */
  figures?: readonly string[];
}

interface FeeScheduleProps {
  caption: string;
  showCaption?: boolean;
  rows: readonly FeeScheduleRow[];
  columns?: readonly string[];
  /** Column heads, seen from 768px when `columns` is given. */
  nameLabel?: string;
  amountLabel?: string;
  /** Only a client component can pass it. */
  onLinkClick?: (href: string) => void;
  className?: string;
}

// A figure printed with both sides of a dated change wraps at every width.
const amountWidth = (amount: string): string =>
  amount.length > 32 ? "w-36 sm:w-56" : amount.length > 14 ? "w-36 sm:w-auto sm:whitespace-nowrap" : "whitespace-nowrap";

export function FeeSchedule({
  caption,
  showCaption = false,
  rows,
  columns = [],
  nameLabel = "Name",
  amountLabel = "Amount",
  onLinkClick,
  className,
}: FeeScheduleProps) {
  const base = useId();
  return (
    <table className={`w-full border-collapse text-base text-slate-900 ${className ?? ""}`}>
      <caption className={showCaption ? "pb-2 text-left text-sm text-slate-600" : "sr-only"}>{caption}</caption>
      {columns.length > 0 && (
        <thead className="max-md:sr-only">
          <tr className="text-sm text-slate-600">
            <th scope="col" className="pb-1 text-left font-normal">{nameLabel}</th>
            <th scope="col" className="pb-1 pl-2 text-right font-normal">{amountLabel}</th>
            {columns.map((label) => (
              <th key={label} scope="col" className="pb-1 pl-4 text-right font-normal">{label}</th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {rows.map((row, index) => {
          const nameId = `${base}-${index}`;
          const figures = columns.length > 0 ? row.figures : undefined;
          const onPhone = figures?.flatMap((figure, i) => (figure === "—" ? [] : [`${columns[i]} ${figure}`])).join(". ");
          const second = Boolean(row.detail) || Boolean(onPhone);
          const space = `${row.href ? "pt-2.5" : "pt-1.5"} ${second ? "pb-0" : row.href ? "pb-2.5" : "pb-1.5"}`;
          return (
            <Fragment key={`${row.name}-${index}`}>
              <tr data-chosen={row.chosen || undefined} data-own-figure={row.figure}>
                <th
                  id={nameId}
                  scope="row"
                  colSpan={row.amount ? 1 : 2}
                  className={`w-full text-left align-bottom ${row.chosen ? "font-semibold" : "font-normal"} ${space}`}
                >
                  <span id={row.id} className="flex scroll-mt-20 items-end gap-2">
                    {row.href ? (
                      <Link
                        href={row.href}
                        onClick={onLinkClick ? () => onLinkClick(row.href!) : undefined}
                        className={`-my-2.5 inline-flex min-h-11 min-w-0 items-center rounded-sm py-2.5 text-teal-700 underline underline-offset-2 hover:text-teal-800 ${FOCUS_RING}`}
                      >
                        {row.name}
                      </Link>
                    ) : (
                      <span className="min-w-0 [overflow-wrap:anywhere]">{row.name}</span>
                    )}
                    {row.amount && <span aria-hidden="true" className={LEADER} />}
                  </span>
                </th>
                {row.amount && (
                  <td className={`text-right align-bottom tabular-nums ${row.chosen ? "font-semibold" : ""} ${space}`}>
                    <span className="flex items-end gap-2">
                      <span aria-hidden="true" className={`ml-0.5 ${LEADER}`} />
                      <span className={amountWidth(row.amount)}>
                        {rangeText(row.amount)}
                      </span>
                    </span>
                  </td>
                )}
                {figures?.map((figure, i) => (
                  <td key={columns[i]} className={`hidden whitespace-nowrap pl-4 text-right align-bottom tabular-nums md:table-cell ${space}`}>
                    {figure}
                  </td>
                ))}
              </tr>
              {second && (
                <tr className={row.detail ? undefined : "md:hidden"}>
                  <td colSpan={2 + columns.length} headers={nameId} className="pb-2 align-top text-sm text-slate-600">
                    {onPhone && <span className="block md:hidden">{onPhone}</span>}{" "}
                    {row.detail}
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
