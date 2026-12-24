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
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { MissingChoice, missingProps } from "@/components/shared/missing-choice";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { ArrowLeftRight, BarChart3, MapPin } from "lucide-react";

export type CompareMode = "states" | "categories";

const STATE_LABELS: Record<string, string> = Object.fromEntries(STATES.map((s) => [s.code, s.name]));
const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.displayName]));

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
    <>
      {/* Mode Toggle */}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button
          variant={mode === "states" ? "default" : "outline"}
          onClick={() => onModeChange("states")}
        >
          <MapPin className="mr-2 h-5 w-5" aria-hidden="true" />
          Compare States
        </Button>
        <Button
          variant={mode === "categories" ? "default" : "outline"}
          onClick={() => onModeChange("categories")}
        >
          <BarChart3 className="mr-2 h-5 w-5" aria-hidden="true" />
          Compare Categories
        </Button>
      </div>

      {/* Comparison Form */}
      <Card className="mt-6 border-slate-200 shadow-sm">
        <CardContent className="p-6">
          {mode === "states" ? (
            <div className="grid items-start gap-4 sm:grid-cols-3 lg:grid-cols-[1fr_auto_1fr_1fr]">
              <div className="space-y-2">
                <Label htmlFor="compare-state-1">State 1</Label>
                <Select items={STATE_LABELS} value={state1} onValueChange={(v) => onState1Change(v ?? "")}>
                  <SelectTrigger id="compare-state-1" {...missingProps("compare-state-1", missing === "compare-state-1")}><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {STATES.filter((s) => s.code !== state2).map((s) => (
                      <SelectItem key={s.code} value={s.code}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {missing === "compare-state-1" && <MissingChoice id="compare-state-1">Select the first state.</MissingChoice>}
              </div>

              <div className="hidden pt-8.5 lg:block" aria-hidden="true">
                <ArrowLeftRight className="h-5 w-5 text-slate-400" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="compare-state-2">State 2</Label>
                <Select items={STATE_LABELS} value={state2} onValueChange={(v) => onState2Change(v ?? "")}>
                  <SelectTrigger id="compare-state-2" {...missingProps("compare-state-2", missing === "compare-state-2")}><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {STATES.filter((s) => s.code !== state1).map((s) => (
                      <SelectItem key={s.code} value={s.code}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {missing === "compare-state-2" && <MissingChoice id="compare-state-2">Select a second state.</MissingChoice>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="compare-category">Category</Label>
                <Select items={CATEGORY_LABELS} value={category} onValueChange={(v) => onCategoryChange(v ?? "")}>
                  <SelectTrigger id="compare-category" {...missingProps("compare-category", missing === "compare-category")}><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.slug} value={c.slug}>{c.displayName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {missing === "compare-category" && <MissingChoice id="compare-category">Select a category.</MissingChoice>}
              </div>
            </div>
          ) : (
            <div className="grid items-start gap-4 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_auto_1fr]">
              <div className="space-y-2">
                <Label htmlFor="compare-state">State</Label>
                <Select items={STATE_LABELS} value={state1} onValueChange={(v) => onState1Change(v ?? "")}>
                  <SelectTrigger id="compare-state" {...missingProps("compare-state", missing === "compare-state")}><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {STATES.map((s) => (
                      <SelectItem key={s.code} value={s.code}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {missing === "compare-state" && <MissingChoice id="compare-state">Select a state.</MissingChoice>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="compare-category-1">Category 1</Label>
                <Select items={CATEGORY_LABELS} value={category} onValueChange={(v) => onCategoryChange(v ?? "")}>
                  <SelectTrigger id="compare-category-1" {...missingProps("compare-category-1", missing === "compare-category-1")}><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.filter((c) => c.slug !== category2).map((c) => (
                      <SelectItem key={c.slug} value={c.slug}>{c.displayName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {missing === "compare-category-1" && <MissingChoice id="compare-category-1">Select the first category.</MissingChoice>}
              </div>

              <div className="hidden pt-8.5 lg:block" aria-hidden="true">
                <ArrowLeftRight className="h-5 w-5 text-slate-400" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="compare-category-2">Category 2</Label>
                <Select items={CATEGORY_LABELS} value={category2} onValueChange={(v) => onCategory2Change(v ?? "")}>
                  <SelectTrigger id="compare-category-2" {...missingProps("compare-category-2", missing === "compare-category-2")}><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.filter((c) => c.slug !== category).map((c) => (
                      <SelectItem key={c.slug} value={c.slug}>{c.displayName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {missing === "compare-category-2" && <MissingChoice id="compare-category-2">Select a second category.</MissingChoice>}
              </div>
            </div>
          )}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            {consent}
            <Button onClick={onCompare} disabled={loading} className="h-11 w-full px-6 sm:w-auto">
              {loading ? "Comparing..." : "Compare"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
