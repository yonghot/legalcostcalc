import { Metadata } from "next";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { ContactForm } from "@/components/shared/contact-form";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { safeJsonLd } from "@/lib/utils/json-ld";
import { buildMeta } from "@/lib/seo";
import { PageHeader } from "@/components/shared/page-header";
import { PublishedBy } from "@/components/shared/published-by";
import { Section } from "@/components/shared/section";
import { PUBLISHER } from "@/lib/constants/publisher";
import { PAGE_WIDTH, TEXT_LINK } from "@/lib/utils/styles";

export const metadata: Metadata = buildMeta({
  title: "Contact Us — Questions, Corrections & Feedback",
  description:
    "Questions, corrections or feedback about a figure, its source or the calculator? Send a message through the form or email the publisher.",
  path: "/contact",
  skipFit: true,
});

const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: "Contact", href: "/contact" },
];

export default function ContactPage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: "Contact LegalCostCalc",
    description:
      "Questions, corrections or feedback about a figure, its source or the calculator? Send us a message.",
    url: "https://legalcostcalc.co/contact",
    isPartOf: {
      "@type": "WebSite",
      name: "LegalCostCalc",
      url: "https://legalcostcalc.co",
    },
  };

  return (
    <div className="pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }}
      />
      <BreadcrumbSchema items={BREADCRUMBS} />
      <DisclaimerNote />
      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title="Contact Us"
          lead="Questions, corrections or feedback about a figure or the calculator? Send us a message."
        />
        <p className="mt-3 max-w-read text-base text-slate-700">
          We do not provide legal advice, represent clients, or comment on individual legal matters. Please consult a
          licensed attorney in your jurisdiction for legal guidance.
        </p>
        <div className="mt-6 max-w-note">
          <ContactForm />
        </div>

        <Section heading="What we can help with">
          <ul className="max-w-read list-disc space-y-2 pl-5 text-base text-slate-700">
            <li>Questions about a figure, its source or the calculator</li>
            <li>Corrections or data errors you have noticed</li>
            <li>Suggestions to improve the calculator</li>
            <li>General feedback about the site</li>
          </ul>
        </Section>

        <Section heading="Email">
          <div className="max-w-read space-y-4 text-base text-slate-700">
            <p>
              You can also reach us directly at{" "}
              <a href={`mailto:${PUBLISHER.email}`} className={TEXT_LINK}>
                {PUBLISHER.email}
              </a>
              .
            </p>
            <p>{PUBLISHER.correctionText}</p>
            <PublishedBy linkClassName={TEXT_LINK} />
          </div>
        </Section>
      </div>
    </div>
  );
}
