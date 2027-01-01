export type PostedKind = "ch7" | "ch13" | "divorce-uncontested" | "divorce-uncontested-kids";

/** Flat fees that law firms post on their own websites, the court's fee not in them. */
export interface PostedFees {
  kind: PostedKind;
  /** What the prices are, after their number: "35 posted Chapter 7 fees". */
  name: string;
  /** The days they were read, in words. */
  read: string;
  firms: number;
  states: number;
  /** A quarter of the firms ask this or less, half the middle or less, three quarters the high or less. */
  low: number;
  middle: number;
  high: number;
  /** One per firm, lowest first. */
  prices: readonly number[];
}
