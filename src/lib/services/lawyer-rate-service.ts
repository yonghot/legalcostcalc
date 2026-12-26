import { findLawyerRate, LAWYER_RATE_SOURCE, NATIONAL_LAWYER_RATE } from "@/lib/repositories/lawyer-rate-repository";

export { LAWYER_RATE_SOURCE, NATIONAL_LAWYER_RATE };

/** The average hourly rate of lawyers in a state. A page shows the one state it is about, never the whole list (Clio). */
export const getLawyerRate = (stateCode: string): number | null => findLawyerRate(stateCode);
