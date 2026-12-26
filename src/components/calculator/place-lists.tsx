import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { MissingChoice, missingProps } from "@/components/shared/missing-choice";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";

export const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.displayName]));
export const STATE_LABELS: Record<string, string> = Object.fromEntries(STATES.map((s) => [s.code, s.name]));

interface PlaceListsProps {
  hidden: boolean;
  category: string;
  stateCode: string;
  /** The list a press found empty. */
  missing: "category" | "state" | null;
  onCategory: (slug: string) => void;
  onState: (code: string) => void;
}

/** Legal matter and state. */
export function PlaceLists({ hidden, category, stateCode, missing, onCategory, onState }: PlaceListsProps) {
  return (
    <div id="calculator-choices" hidden={hidden} className="grid gap-4 sm:grid-cols-2">
      <div data-visit-field="matter" className="space-y-2">
        <Label htmlFor="category" className="text-base font-semibold">Legal matter</Label>
        <Select items={CATEGORY_LABELS} value={category} onValueChange={(v) => onCategory(v ?? "")}>
          <SelectTrigger id="category" className="border-slate-300 text-base" {...missingProps("category", missing === "category")}>
            <SelectValue placeholder="Select category..." />
          </SelectTrigger>
          {/* Drawn outside this box, so the list carries the box's name for the visit events itself. */}
          <SelectContent data-visit-calc="cost_calculator" data-visit-field="matter">
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat.slug} value={cat.slug}>
                {cat.displayName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {missing === "category" && <MissingChoice id="category">Select a legal matter first.</MissingChoice>}
      </div>

      <div data-visit-field="state" className="space-y-2">
        <Label htmlFor="state" className="text-base font-semibold">State</Label>
        <Select items={STATE_LABELS} value={stateCode} onValueChange={(v) => onState(v ?? "")}>
          <SelectTrigger id="state" className="border-slate-300 text-base" {...missingProps("state", missing === "state")}>
            <SelectValue placeholder="Select state..." />
          </SelectTrigger>
          <SelectContent data-visit-calc="cost_calculator" data-visit-field="state">
            {STATES.map((state) => (
              <SelectItem key={state.code} value={state.code}>
                {state.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {missing === "state" && <MissingChoice id="state">Select a state first.</MissingChoice>}
      </div>
    </div>
  );
}
