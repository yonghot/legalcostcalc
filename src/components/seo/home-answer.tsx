import { RateCredit } from "@/components/seo/rate-credit";
import { NATIONAL_LAWYER_RATE } from "@/lib/services/lawyer-rate-service";

export function HomeAnswer() {
  return (
    <>
      The calculator multiplies your hours by your state&apos;s average hourly lawyer rate and adds the court&apos;s
      filing fee where it is one plain amount. Across the US that rate averages ${NATIONAL_LAWYER_RATE} an hour (<RateCredit />); the total depends on the
      matter, the state and the hours.
    </>
  );
}
