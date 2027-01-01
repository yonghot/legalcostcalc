import Link from "next/link";
import { CATEGORIES } from "@/lib/constants/categories";
import { FOCUS_RING_DARK } from "@/lib/utils/styles";
import { ManageConsentLink } from "@/components/consent/manage-consent-link";
import { ClearMyData } from "@/components/shared/clear-my-data";
import { Disclaimer } from "@/components/shared/disclaimer";
import { FeedbackLink } from "@/components/shared/feedback-link";
import { PublishedBy } from "@/components/shared/published-by";
import { PUBLISHER } from "@/lib/constants/publisher";
import { latestContentYear } from "@/lib/content-dates";

const footerLink = `inline-flex min-h-11 items-center py-3 lg:py-1.5 rounded-sm text-sm text-slate-300 hover:text-teal-400 lg:min-h-8 ${FOCUS_RING_DARK}`;
const textLink = `rounded-sm text-slate-300 underline hover:text-teal-400 ${FOCUS_RING_DARK}`;
const heading = "mb-3 text-base font-semibold text-white";

const CALCULATOR_LINKS = [
  { href: "/", label: "Cost Calculator" },
  { href: "/compare", label: "Compare Costs" },
] as const;

const GUIDE_LINKS = [
  { href: "/legal-cost-statistics", label: "Legal Cost Statistics" },
  { href: "/about", label: "About & Methodology" },
  { href: "/updates", label: "Updates" },
  { href: "/contact", label: "Contact" },
] as const;

export function Footer() {
  const currentYear = latestContentYear();

  return (
    <footer className="border-t border-slate-800 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <Disclaimer id="disclaimer" />
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className={heading}>LegalCostCalc</p>
            <p className="text-sm text-slate-400">
              Official court and government figures for every US state and DC, and a
              calculator for the lawyer&apos;s hours.
            </p>
            <PublishedBy className="mt-3 text-sm text-slate-400" linkClassName={textLink} />
            <p className="mt-1 text-sm text-slate-400">
              Corrections and questions:{" "}
              <a href={`mailto:${PUBLISHER.email}`} className={textLink}>
                {PUBLISHER.email}
              </a>
            </p>
          </div>

          <div>
            <h3 className={heading}>Legal Categories</h3>
            <ul>
              {CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <Link href={`/category/${cat.slug}`} className={footerLink}>
                    {cat.displayName} Costs
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className={heading}>Resources</h3>
            <ul>
              {CALCULATOR_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={footerLink}>
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/settlement-estimator" className={footerLink}>
                  Settlement Estimator
                </Link>
              </li>
              <li>
                <Link href="/chapter-7-income-limits" className={footerLink}>
                  Chapter 7 Income Limits
                </Link>
              </li>
              <li>
                <Link href="/small-estate-affidavit" className={footerLink}>
                  Small Estate Affidavit
                </Link>
              </li>
              <li>
                <Link href="/how-legal-fees-work" className={footerLink}>
                  How Legal Fees Work
                </Link>
              </li>
              {GUIDE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={footerLink}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className={heading}>Site</h3>
            <ul>
              <li>
                <FeedbackLink className={`text-left ${footerLink}`} />
              </li>
              <li>
                <Link href="/embed" className={footerLink}>
                  Embed Calculator
                </Link>
              </li>
              <li>
                <Link href="/privacy" className={footerLink}>
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className={footerLink}>
                  Terms of Service
                </Link>
              </li>
              <li>
                <ManageConsentLink className={`text-left ${footerLink}`} />
              </li>
              <li>
                <ClearMyData variant="link" className={`text-left ${footerLink}`} />
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-800 pt-6 text-sm text-slate-400">
          &copy; {currentYear} LegalCostCalc. All rights reserved. Not a law firm. Not legal advice.
        </div>
      </div>
    </footer>
  );
}
