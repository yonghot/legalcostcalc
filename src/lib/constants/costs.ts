import { Complexity } from "@/lib/types";

export const VALID_COMPLEXITIES: readonly Complexity[] = [
  "simple",
  "moderate",
  "complex",
] as const;

export const DEFAULT_COMPLEXITY: Complexity = "moderate";

/** Maximum number of state codes allowed in a comparison request */
export const MAX_COMPARISON_STATES = 2;

/** Maximum allowed length for filter string parameters to prevent abuse */
export const MAX_FILTER_PARAM_LENGTH = 100;

/** Default state slug used for category links on the homepage and footer */
export const DEFAULT_STATE_SLUG = "california";

// Copy of LAWYER_RATE_SOURCE for browser code, which must not bundle the rate file (a test keeps them equal).
export const RATE_CREDIT = {
  label: "Clio, October 2026",
  url: "https://www.clio.com/resources/legal-trends/compare-lawyer-rates/",
} as const;
