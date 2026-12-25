"use client";

import Link from "next/link";
import { BUTTON_OUTLINE, STANDALONE_LINK } from "@/lib/utils/styles";
import { trackEvent } from "@/lib/analytics";
import { nextStepsFor, type NextStep, type NextStepPlacement } from "@/lib/next-steps";

export { nextStepsFor };

function trackNextStep(placement: NextStepPlacement, step: NextStep) {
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
  placement?: NextStepPlacement;
  className?: string;
}

/** The first step as the one outlined button, up to three more as text links, each with its half sentence. */
export function NextSteps({
  steps,
  categorySlug,
  categoryName = "",
  placement = "result",
  className,
}: NextStepsProps) {
  const items = (steps ?? nextStepsFor(categorySlug, categoryName)).slice(0, 4);
  if (items.length === 0) return null;
  const headingId = `next-steps-${placement}`;

  return (
    <section data-next-step={placement} aria-labelledby={headingId} className={className}>
      <h2 id={headingId} className="text-xl font-semibold text-slate-900">
        Next steps
      </h2>
      <ul className="mt-3 space-y-4">
        {items.map((step, index) => (
          <li key={step.id}>
            <Link
              href={step.href}
              onClick={() => trackNextStep(placement, step)}
              className={index === 0 ? BUTTON_OUTLINE : STANDALONE_LINK}
            >
              {step.title}
            </Link>{" "}
            <p className={`max-w-note text-sm text-slate-600 ${index === 0 ? "mt-1" : ""}`}>{step.hint}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
