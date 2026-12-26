/** Default state slug used for category links on the homepage and footer */
export const DEFAULT_STATE_SLUG = "california";

// Copy of LAWYER_RATE_SOURCE for browser code, which must not bundle the rate file (a test keeps them equal).
export const RATE_CREDIT = {
  label: "Clio, October 2026",
  url: "https://www.clio.com/resources/legal-trends/compare-lawyer-rates/",
} as const;
