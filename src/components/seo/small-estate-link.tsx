import { CheckLink } from "@/components/calculator/check-link";
import type { FactGroup } from "@/lib/services/official-facts-service";

/** Under a state's small estate limit: the check, with that state chosen. */
export function SmallEstateLink({ group, stateCode, where }: { group: FactGroup; stateCode: string; where: string }) {
  if (!group.facts.some((fact) => fact.id === "small-estate-limit")) return null;
  return (
    <p className="mt-3 max-w-read text-base text-slate-700">
      <CheckLink check="estate" stateCode={stateCode}>
        Check the limit, the wait and the form
      </CheckLink>{" "}
      {`for a small estate in ${where}.`}
    </p>
  );
}
