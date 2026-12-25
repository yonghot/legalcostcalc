import Link from "next/link";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { Smart404Suggestions } from "@/components/shared/smart-404-suggestions";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { proseState } from "@/lib/utils/format";
import { FOCUS_RING, PAGE_WIDTH, STANDALONE_LINK } from "@/lib/utils/styles";
import { POPULAR_STATE_CODES_SHORT, POPULAR_CATEGORY_SLUGS } from "@/lib/constants/popular";

export default function NotFound() {
  const popularStates = STATES.filter((s) =>
    (POPULAR_STATE_CODES_SHORT as readonly string[]).includes(s.code),
  );
  const popularCategories = CATEGORIES.filter((c) =>
    (POPULAR_CATEGORY_SLUGS as readonly string[]).includes(c.slug),
  );

  return (
    <>
    <DisclaimerNote />
    <div className={`${PAGE_WIDTH} pt-8 pb-16`}>
      <div className="flex flex-col items-center text-center">
        <h1 className="text-3xl font-bold text-slate-900">Page Not Found</h1>
        <p className="mt-3 max-w-md text-slate-600">
          The page you&apos;re looking for doesn&apos;t exist. Try one of these
          popular legal cost pages instead.
        </p>
        <Link
          href="/"
          className={`mt-6 inline-flex min-h-11 items-center rounded-md bg-teal-700 px-6 text-base font-medium text-white transition-colors hover:bg-teal-800 ${FOCUS_RING}`}
        >
          Back to Calculator
        </Link>

        <Smart404Suggestions />
      </div>

      <div className="mt-16 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 text-xl font-semibold text-slate-900">
            Popular States
          </h2>
          <ul>
            {popularStates.map((state) => (
              <li key={state.code}>
                <Link href={`/${state.slug}`} className={STANDALONE_LINK}>
                  Legal Costs in {proseState(state.name)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-xl font-semibold text-slate-900">
            Popular Categories
          </h2>
          <ul>
            {popularCategories.map((cat) => (
              <li key={cat.slug}>
                <Link href={`/category/${cat.slug}`} className={STANDALONE_LINK}>
                  {cat.displayName} Cost by State
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-16">
        <Disclaimer id="disclaimer" />
      </div>
    </div>
    </>
  );
}
