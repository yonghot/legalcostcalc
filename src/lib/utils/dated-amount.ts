import { formatDate } from "@/lib/content-dates";

interface Dated {
  amount: string | null;
  upcoming: { date: string; amount?: string } | null;
}

// Pages are built once, so a figure with a dated change prints both sides and stays right after the date.
export function datedAmount({ amount, upcoming }: Dated): string | null {
  if (!amount || !upcoming?.amount) return amount;
  return `${amount} before ${formatDate(upcoming.date, "day")}; ${upcoming.amount} from then`;
}
