import Link from "next/link";
import { BUTTON_OUTLINE, TEXT_LINK } from "@/lib/utils/styles";

export function HubNextStep({ className }: { className?: string }) {
  return (
    <div data-visit-section="next-steps" className={className}>
      <Link href="/" className={BUTTON_OUTLINE}>
        Calculate your own estimate
      </Link>
      <p className="mt-3 max-w-read text-base text-slate-700">
        How these fees are billed is explained in{" "}
        <Link href="/how-legal-fees-work" className={TEXT_LINK}>
          how legal fees work
        </Link>
        . To weigh two states against each other, use the{" "}
        <Link href="/compare" className={TEXT_LINK}>
          compare tool
        </Link>
        .
      </p>
    </div>
  );
}
