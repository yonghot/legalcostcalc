"use client";

import { useRef } from "react";
import { trackEvent } from "@/lib/analytics";
import { STATES } from "@/lib/constants/states";
import { useEarlyInput } from "@/lib/hooks/use-early-input";
import { FOCUS_RING } from "@/lib/utils/styles";

const BY_NAME = [...STATES].sort((a, b) => a.name.localeCompare(b.name));

function goTo(slug: string) {
  trackEvent("related_click", { link_module: "state_jump", link_url: `#${slug}` });
  if (window.location.hash === `#${slug}`) document.getElementById(slug)?.scrollIntoView();
  else window.location.hash = slug;
}

/** Above a table of all states: the list goes to the state's own line, and Back returns here. */
export function StateJump({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEarlyInput(box);
  return (
    <div ref={box} className={className}>
      <label htmlFor="state-jump" className="block text-base font-semibold text-slate-900">
        Go to your state
      </label>
      <select
        id="state-jump"
        defaultValue=""
        autoComplete="off"
        onChange={(event) => goTo(event.target.value)}
        className={`mt-1 h-11 w-full max-w-xs cursor-pointer rounded-md border border-slate-300 bg-white px-3 text-base text-slate-900 ${FOCUS_RING}`}
      >
        <option value="" disabled>
          Select state...
        </option>
        {BY_NAME.map((state) => (
          <option key={state.code} value={state.slug}>
            {state.name}
          </option>
        ))}
      </select>
    </div>
  );
}
