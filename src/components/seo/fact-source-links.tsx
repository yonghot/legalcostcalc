import { Fragment } from "react";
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
            className="text-teal-700 underline hover:text-teal-800"
          >
            {source.citation}
          </a>
        </Fragment>
      ))}
    </>
  );
}
