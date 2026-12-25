import { Fragment, useId, type ReactNode } from "react";
import Link from "next/link";
import { FOCUS_RING } from "@/lib/utils/styles";

export interface FeeScheduleRow {
  name: string;
  amount?: string | null;
  /** The second line, under the name. */
  detail?: ReactNode;
  href?: string;
  chosen?: boolean;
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
          const second = Boolean(row.detail) || Boolean(figures);
          const space = `${row.href ? "pt-2.5" : "pt-1.5"} ${second ? "pb-0" : row.href ? "pb-2.5" : "pb-1.5"}`;
          return (
            <Fragment key={`${row.name}-${index}`}>
              <tr data-chosen={row.chosen || undefined}>
                <th
                  id={nameId}
                  scope="row"
                  colSpan={row.amount ? 1 : 2}
                  className={`w-full text-left align-bottom ${row.chosen ? "font-semibold" : "font-normal"} ${space}`}
                >
                  <span className="flex items-end gap-2">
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
                    {row.amount && <span aria-hidden="true" className="mb-1.5 min-w-0 flex-1 border-b-2 border-dotted border-slate-300" />}
                  </span>
                </th>
                {row.amount && (
                  <td className={`pl-2 text-right align-bottom tabular-nums ${row.chosen ? "font-semibold" : ""} ${space}`}>
                    {row.amount.length > 14 ? (
                      <span className="block w-36 sm:w-auto sm:whitespace-nowrap">{row.amount}</span>
                    ) : (
                      <span className="whitespace-nowrap">{row.amount}</span>
                    )}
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
                    {figures && (
                      <span className="block md:hidden">{figures.map((figure, i) => `${columns[i]} ${figure}`).join(". ")}</span>
                    )}{" "}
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
