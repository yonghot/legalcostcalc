import { LAWYER_RATE_SOURCE } from "@/lib/services/lawyer-rate-service";
import { TEXT_LINK } from "@/lib/utils/styles";

/** Beside every average hourly rate: whose figure it is, in words and a link only (no logo). */
export function RateCredit() {
  return (
    <a href={LAWYER_RATE_SOURCE.url} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
      {LAWYER_RATE_SOURCE.name}, {LAWYER_RATE_SOURCE.updated.replace(" ", "\u00a0")}
    </a>
  );
}
