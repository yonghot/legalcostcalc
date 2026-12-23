import { Fragment } from "react";
import { FOCUS_RING } from "@/lib/utils/styles";
import type { DivorceFactSource } from "@/lib/services/divorce-court-facts-service";

export function FactSourceLinks({ sources }: { sources: readonly DivorceFactSource[] }) {
  return (
    <>
      {sources.map((source, i) => (
        <Fragment key={source.url}>
          {i > 0 && "; "}
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`rounded-sm text-teal-700 underline hover:text-teal-800 ${FOCUS_RING}`}
          >
            {source.citation}
          </a>
        </Fragment>
      ))}
    </>
  );
}
