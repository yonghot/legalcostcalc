import { remember } from "@/lib/hooks/use-kept";

export interface ComparePreset {
  state: string;
  matter: string;
}

/** Fills the comparison form in memory before its page opens: the address must never carry a state or a matter. */
export function presetComparison({ state, matter }: ComparePreset): void {
  remember("compare|mode", "states");
  remember("compare|state-1", state);
  remember("compare|state-2", "");
  remember("compare|matter-1", matter);
  remember("compare|matter-2", "");
  remember("compare|states", null);
  remember("compare|matters", null);
}
