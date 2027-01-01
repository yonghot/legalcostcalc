import Link from "next/link";
import { Section } from "@/components/shared/section";
import { driversHeading } from "@/lib/constants/categories";
import type { FaqEntry } from "@/lib/seo/state-faq";
import type { CategoryInfo } from "@/lib/types/category";
import { proseStates } from "@/lib/utils/format";
import { STANDALONE_LINK } from "@/lib/utils/styles";

/** `first`: what law firms' own prices show, ahead of the matter's notes. */
export function CostDrivers({ categoryInfo, first }: { categoryInfo: CategoryInfo; first?: string }) {
  const notes = [...(first ? [first] : []), ...(categoryInfo.costFormationNotes ?? [])];
  if (notes.length === 0) return null;
  return (
    <Section id="how-costs-work" heading={first ? "What raises the price" : driversHeading(categoryInfo.slug)}>
      <div className="max-w-read space-y-4 text-base text-slate-700">
        {notes.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </Section>
  );
}

/** Visible text only: never also emitted as FAQPage JSON-LD. */
export function PageFaq({ questions }: { questions: readonly FaqEntry[] }) {
  if (questions.length === 0) return null;
  return (
    <Section id="faq" heading="Questions and answers">
      <dl className="max-w-read space-y-6">
        {questions.map((faq) => (
          <div key={faq.question}>
            <dt className="text-base font-semibold text-slate-900">{proseStates(faq.question)}</dt>
            <dd className="mt-2 text-base text-slate-700">
              {proseStates(faq.answer)}{" "}
              {faq.link && (
                <span className="block">
                  <Link href={faq.link.href} className={STANDALONE_LINK}>
                    {faq.link.label}
                  </Link>
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
