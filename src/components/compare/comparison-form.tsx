"use client";

import { useRef, type ReactNode } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { FilingChoice, HoursField } from "@/components/calculator/case-chooser";
import { MissingChoice, missingProps } from "@/components/shared/missing-choice";
import type { EntryProblem } from "@/lib/calculator-answer";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { useEarlyInput } from "@/lib/hooks/use-early-input";
import type { FilingFee } from "@/lib/services/official-facts-service";

const STATE_LABELS: Record<string, string> = Object.fromEntries(STATES.map((s) => [s.code, s.name]));
const MATTER_LABELS: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.displayName]));

export const VISIT_FIELD: Record<string, string> = {
  "compare-state-1": "first_side",
  "compare-state-2": "second_side",
  "compare-category": "same_for_both",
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
  state1: string;
  onState1Change: (value: string) => void;
  state2: string;
  onState2Change: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  hours: string;
  onHoursChange: (value: string) => void;
  problem: EntryProblem | null;
  fees: readonly FilingFee[];
  filing: string;
  onFiling: (id: string) => void;
  onCompare: () => void;
  /** The list to point at: the button was pressed while its choice was still missing. */
  missing: string | null;
  consent: ReactNode;
  loading: boolean;
}

export function ComparisonForm(props: ComparisonFormProps) {
  const { state1, state2, category, hours, problem, fees, filing, missing, consent, loading } = props;
  const root = useRef<HTMLDivElement>(null);
  useEarlyInput(root);
  // Personal injury is not billed by the hour, so it is not on this list.
  const hourly = Object.fromEntries(Object.entries(MATTER_LABELS).filter(([slug]) => slug !== "personal-injury"));

  return (
    <div ref={root} data-visit-calc="compare" data-visit-section="calculator" className="mt-4 space-y-4">
      <form id="case-form" method="dialog" autoComplete="off" hidden />
      <div className="grid items-start gap-4 sm:grid-cols-3">
        <Pick id="compare-state-1" label="First state" items={STATE_LABELS} without={state2} value={state1} onChange={props.onState1Change} missing={missing} ask="Select the first state." />
        <Pick id="compare-state-2" label="Second state" items={STATE_LABELS} without={state1} value={state2} onChange={props.onState2Change} missing={missing} ask="Select a second state." />
        <Pick id="compare-category" label="Legal matter" items={hourly} value={category} onChange={props.onCategoryChange} missing={missing} ask="Select a legal matter." />
      </div>

      <FilingChoice fees={fees} filing={filing} onFiling={props.onFiling} />
      <div data-visit-field="hours" className="max-w-note space-y-2">
        <HoursField value={hours} problem={problem} onType={(_box, value) => props.onHoursChange(value)} />
      </div>

      {consent}
      <Button onClick={props.onCompare} disabled={loading} className="h-11 w-full px-6 text-base hover:bg-teal-800 sm:w-auto">
        {loading ? "Comparing..." : "Compare"}
      </Button>
    </div>
  );
}
