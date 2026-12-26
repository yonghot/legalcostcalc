"use client";

import Link from "next/link";
import { BUTTON_OUTLINE, STANDALONE_LINK } from "@/lib/utils/styles";
import { trackEvent } from "@/lib/analytics";
import { presetComparison } from "@/lib/compare-preset";
import { nextStepsFor, type NextStep, type NextStepPlacement } from "@/lib/next-steps";

export { nextStepsFor };

function openNextStep(placement: NextStepPlacement, step: NextStep) {
  if (step.preset) presetComparison(step.preset);
  trackEvent("related_click", {
    link_module: "next_step",
    link_context: `${placement}_${step.id}`,
    link_url: step.href,
  });
}

interface NextStepsProps {
  steps?: NextStep[];
  categorySlug?: string;
  categoryName?: string;
  /** The state of the shown result. */
  state?: { code: string; name: string };
  placement?: NextStepPlacement;
  className?: string;
}

/** The first step as the one outlined button, up to three more as text links, each with its half sentence. */
export function NextSteps({
  steps,
  categorySlug,
  categoryName = "",
  state,
  placement = "result",
  className,
}: NextStepsProps) {
  const items = (steps ?? nextStepsFor(categorySlug, categoryName, state)).slice(0, 4);
  if (items.length === 0) return null;
  const headingId = `next-steps-${placement}`;

  return (
    <section data-next-step={placement} data-visit-section="next-steps" aria-labelledby={headingId} className={className}>
      <h2 id={headingId} className="text-xl font-semibold text-slate-900">
        Next steps
      </h2>
      <ul className="mt-3 space-y-4">
        {items.map((step, index) => (
          <li key={step.id}>
            <Link
              href={step.href}
              onClick={() => openNextStep(placement, step)}
              className={index === 0 ? BUTTON_OUTLINE : STANDALONE_LINK}
            >
              {step.title}
            </Link>{" "}
            {step.hint && <p className={`max-w-note text-sm text-slate-600 ${index === 0 ? "mt-1" : ""}`}>{step.hint}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
