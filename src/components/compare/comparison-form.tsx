"use client";

import type { ReactNode } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MissingChoice, missingProps } from "@/components/shared/missing-choice";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { FOCUS_RING } from "@/lib/utils/styles";

export type CompareMode = "states" | "categories";

const STATE_LABELS: Record<string, string> = Object.fromEntries(STATES.map((s) => [s.code, s.name]));
const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.displayName]));

const MODES: ReadonlyArray<[CompareMode, string]> = [
  ["states", "Two states"],
  ["categories", "Two legal matters"],
];

export const VISIT_FIELD: Record<string, string> = {
  "compare-state-1": "first_side",
  "compare-state-2": "second_side",
  "compare-category": "same_for_both",
  "compare-category-1": "first_side",
  "compare-category-2": "second_side",
  "compare-state": "same_for_both",
};

interface PickProps {
  id: string;
  label: string;
  items: Record<string, string>;
  /** Already chosen in the other list. */
  without?: string;
  value: string;
  onChange: (value: string) => void;
  missing: string | null;
  ask: string;
}

function Pick({ id, label, items, without, value, onChange, missing, ask }: PickProps) {
  return (
    <div data-visit-field={VISIT_FIELD[id]} className="space-y-2">
      <Label htmlFor={id} className="text-base font-semibold">{label}</Label>
      <Select items={items} value={value} onValueChange={(v) => onChange(v ?? "")}>
        <SelectTrigger id={id} className="border-slate-300 text-base" {...missingProps(id, missing === id)}>
          <SelectValue placeholder="Select..." />
        </SelectTrigger>
        {/* Drawn outside this box, so the list carries the box's name for the visit events itself. */}
        <SelectContent data-visit-calc="compare" data-visit-field={VISIT_FIELD[id]}>
          {Object.entries(items)
            .filter(([key]) => key !== without)
            .map(([key, name]) => (
              <SelectItem key={key} value={key}>{name}</SelectItem>
            ))}
        </SelectContent>
      </Select>
      {missing === id && <MissingChoice id={id}>{ask}</MissingChoice>}
    </div>
  );
}

interface ComparisonFormProps {
  mode: CompareMode;
  onModeChange: (mode: CompareMode) => void;
  state1: string;
  onState1Change: (value: string) => void;
  state2: string;
  onState2Change: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  category2: string;
  onCategory2Change: (value: string) => void;
  onCompare: () => void;
  /** The list to point at: the button was pressed while its choice was still missing. */
  missing: string | null;
  consent: ReactNode;
  loading: boolean;
}

export function ComparisonForm({
  mode,
  onModeChange,
  state1,
  onState1Change,
  state2,
  onState2Change,
  category,
  onCategoryChange,
  category2,
  onCategory2Change,
  onCompare,
  missing,
  consent,
  loading,
}: ComparisonFormProps) {
  return (
    <div data-visit-calc="compare" data-visit-section="calculator" className="mt-4 space-y-4">
      <div role="group" aria-label="What to compare" data-visit-field="mode" className="flex flex-wrap gap-x-6">
        {MODES.map(([key, name]) => (
          <button
            key={key}
            type="button"
            aria-pressed={mode === key}
            onClick={() => onModeChange(key)}
            className={`min-h-11 border-b-2 text-base ${FOCUS_RING} ${
              mode === key ? "border-teal-700 font-semibold text-slate-900" : "border-transparent text-slate-700 hover:text-teal-700"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {mode === "states" ? (
        <div className="grid items-start gap-4 sm:grid-cols-3">
          <Pick id="compare-state-1" label="First state" items={STATE_LABELS} without={state2} value={state1} onChange={onState1Change} missing={missing} ask="Select the first state." />
          <Pick id="compare-state-2" label="Second state" items={STATE_LABELS} without={state1} value={state2} onChange={onState2Change} missing={missing} ask="Select a second state." />
          <Pick id="compare-category" label="Legal matter" items={CATEGORY_LABELS} value={category} onChange={onCategoryChange} missing={missing} ask="Select a legal matter." />
        </div>
      ) : (
        <div className="grid items-start gap-4 sm:grid-cols-3">
          <Pick id="compare-category-1" label="First matter" items={CATEGORY_LABELS} without={category2} value={category} onChange={onCategoryChange} missing={missing} ask="Select the first matter." />
          <Pick id="compare-category-2" label="Second matter" items={CATEGORY_LABELS} without={category} value={category2} onChange={onCategory2Change} missing={missing} ask="Select a second matter." />
          <Pick id="compare-state" label="State" items={STATE_LABELS} value={state1} onChange={onState1Change} missing={missing} ask="Select a state." />
        </div>
      )}

      {consent}
      <Button onClick={onCompare} disabled={loading} className="h-11 w-full px-6 text-base hover:bg-teal-800 sm:w-auto">
        {loading ? "Comparing..." : "Compare"}
      </Button>
    </div>
  );
}
