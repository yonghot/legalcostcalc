import type { DivorceFact, FeePlace } from "@/lib/services/divorce-court-facts-service";
import { formatFee } from "@/lib/utils/format";

const CELL = "py-1.5 pl-3 text-right align-top tabular-nums";

function PlaceRow({ place, withChildren }: { place: FeePlace; withChildren: boolean }) {
  const more = [...(place.joint === undefined ? [] : [`Filing together: ${formatFee(place.joint)}`]), ...(place.note ? [place.note] : [])];
  return (
    <tr className="border-t border-slate-200">
      <th scope="row" className="py-1.5 text-left align-top font-normal">
        {place.name}
        {more.map((line) => (
          <span key={line} className="block text-slate-600">{" "}{line}</span>
        ))}
      </th>
      <td className={CELL}>{formatFee(place.amount)}</td>
      {withChildren && <td className={CELL}>{place.withChildren === undefined ? "Not listed" : formatFee(place.withChildren)}</td>}
    </tr>
  );
}

/** The counties read in a state whose filing fee differs by county; nothing for any other state. */
export function CountyFeeTable({ fee }: { fee: DivorceFact }) {
  if (fee.status === "not-verified" || !fee.places) return null;
  const withChildren = fee.withChildren !== undefined;
  const unit = fee.places.every((place) => place.name.endsWith(" Parish")) ? "Parish" : "County";
  const other = unit === "Parish" ? "parish" : fee.places.some((place) => place.name.startsWith("City of ")) ? "county or city" : "county";
  const covered = fee.summary.includes("most counties") || fee.places.some((place) => place.name.startsWith("All other "));
  return (
    <>
      <table className="mt-4 w-full max-w-2xl border-collapse break-words text-sm text-slate-900">
        <caption className="pb-1 text-left text-base font-semibold">Filing fee by {unit.toLowerCase()}</caption>
        <thead>
          <tr className="text-slate-600">
            <th scope="col" className="pb-1 text-left align-bottom font-normal">{unit}</th>
            <th scope="col" className="pb-1 pl-3 text-right align-bottom font-normal">Fee</th>
            {withChildren && <th scope="col" className="pb-1 pl-3 text-right align-bottom font-normal">With minor children</th>}
          </tr>
        </thead>
        <tbody>
          {fee.places.map((place) => (
            <PlaceRow key={place.name} place={place} withChildren={withChildren} />
          ))}
        </tbody>
      </table>
      {!covered && (
        <p className="mt-3 max-w-read text-base text-slate-700">
          For a {other} not in the table, the court clerk there can tell you the amount.
        </p>
      )}
    </>
  );
}
