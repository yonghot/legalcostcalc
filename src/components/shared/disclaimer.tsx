import { DISCLAIMER_SHORT, DISCLAIMER_TEXT } from "@/lib/constants/disclaimer";
import { FOCUS_RING } from "@/lib/utils/styles";

/** The strip under the header: inline text so it never takes more than two lines at 320px. */
export function DisclaimerNote({ className }: { className?: string }) {
  return (
    <div className={`border-b border-amber-200 bg-amber-50 ${className ?? ""}`}>
      <p className="mx-auto max-w-6xl px-3 py-2 text-sm text-amber-800 sm:px-6 lg:px-8">
        {DISCLAIMER_SHORT}{" "}
        <a href="#disclaimer" className={`rounded-sm py-3 text-amber-800 underline underline-offset-2 hover:text-amber-900 ${FOCUS_RING}`}>
          Read the full disclaimer
        </a>
      </p>
    </div>
  );
}

export function Disclaimer({ id }: { id?: string }) {
  return (
    <div id={id} className="scroll-mt-24 rounded-md border border-amber-200 bg-amber-50 p-4">
      <p className="max-w-note text-sm text-amber-800">{DISCLAIMER_TEXT}</p>
    </div>
  );
}
