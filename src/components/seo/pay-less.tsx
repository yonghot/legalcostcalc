import Link from "next/link";
import { Section } from "@/components/shared/section";
import type { FaqLink } from "@/lib/types/category";
import { STANDALONE_LINK } from "@/lib/utils/styles";

const ONE_TASK: FaqLink = { href: "/how-legal-fees-work#limited-scope", label: "Hiring a lawyer for one part of the work only" };
const STATE_HELP: FaqLink = { href: "#by-state", label: "Free help and lawyer referral, on your state's page" };

const WAYS: Readonly<Record<string, readonly FaqLink[]>> = {
  bankruptcy: [{ href: "#court-fees", label: "Paying the court in parts, or a Chapter 7 fee waiver" }, ONE_TASK, STATE_HELP],
  divorce: [
    { href: "#posted-prices", label: "Settling property, children and support first: the flat fees are for that case" },
    { href: "#fee-waiver", label: "Asking the court to waive its fee" },
    ONE_TASK,
    STATE_HELP,
  ],
  dui: [{ href: "/category/criminal-defense#by-state", label: "A public defender, for a person who cannot afford a lawyer" }, STATE_HELP],
  "estate-planning": [
    { href: "/small-estate-affidavit", label: "A small estate affidavit in place of full probate, where the estate is under the state's limit" },
    ONE_TASK,
    STATE_HELP,
  ],
};

/** Where the page and the guide say how a bill gets smaller. */
export function PayLess({ slug }: { slug: string }) {
  const ways = WAYS[slug];
  if (!ways) return null;
  return (
    <Section id="pay-less" heading="Ways to pay less">
      <ul>
        {ways.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} className={STANDALONE_LINK}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
