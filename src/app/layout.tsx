import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SiteChrome } from "@/components/layout/site-chrome";
import { ConsentedAnalytics } from "@/components/consent/consented-analytics";
import { AnalyticsInit } from "@/components/consent/analytics-init";
import { BackAfterAnchor } from "@/components/shared/back-after-anchor";
import { FeedbackWidget } from "@/components/shared/feedback-widget";
import { StartsOverOnClear } from "@/components/shared/starts-over-on-clear";
import { WebVitalsReporter } from "@/components/shared/web-vitals-reporter";
import { AdsenseLoader } from "@/components/ads/adsense-loader";
import { resolveAdsenseClient } from "@/lib/env";
import { buildAdEligibilityRules } from "@/lib/ad-eligibility-rules";
import { CONSENT_DEFAULT_SCRIPT } from "@/lib/consent/default-script";
import { HOME_DESCRIPTION } from "@/lib/constants/benchmarks";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "Legal Fees & Costs by State: Free Calculator — LegalCostCalc",
    template: "%s — LegalCostCalc",
  },
  description: HOME_DESCRIPTION,
  keywords: [
    "legal cost calculator",
    "lawyer cost",
    "attorney fees",
    "divorce cost",
    "DUI cost",
    "bankruptcy cost",
    "legal fees by state",
  ],
  metadataBase: new URL("https://legalcostcalc.co"),
  other: { "google-adsense-account": resolveAdsenseClient() },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "LegalCostCalc",
    url: "https://legalcostcalc.co",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "LegalCostCalc: your hours times your state's average lawyer rate, plus the court fee",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Legal Fees & Costs by State: Free Calculator — LegalCostCalc",
    description: HOME_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    // K09 — Discover hygiene (부속M §5/§9): allow large image previews so
    // hub/insight pages are eligible for Google Discover surfacing. Applies
    // sitewide via metadata inheritance; buildMeta()'s explicit robots
    // overrides (thin-page noindex gate) also set this — see src/lib/seo.ts.
    "max-image-preview": "large",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        {/*
          Consent Mode v2 defaults, region-scoped: EEA/UK/CH denied (Google's
          certified CMP governs there), everywhere else granted. Must stay a
          server-rendered inline script ahead of every Google script, including
          the AdSense loader that follows it here (its route gate lives in
          lib/ad-eligibility-rules.ts).
        */}
        <script id="consent-mode-defaults">{CONSENT_DEFAULT_SCRIPT}</script>
        <AdsenseLoader client={resolveAdsenseClient()} rules={buildAdEligibilityRules()} />
      </head>
      <body
        className="min-h-screen bg-white font-sans text-base text-slate-900 antialiased"
        suppressHydrationWarning
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-white focus:outline-none"
        >
          Skip to main content
        </a>
        <div className="flex min-h-screen flex-col">
          <SiteChrome>
            <StartsOverOnClear>{children}</StartsOverOnClear>
          </SiteChrome>
          <ConsentedAnalytics />
          <AnalyticsInit />
          <BackAfterAnchor />
          <WebVitalsReporter />
          <FeedbackWidget />
        </div>
      </body>
    </html>
  );
}
