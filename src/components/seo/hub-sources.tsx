import { MethodNote } from "@/components/seo/method-note";
import { SourceList } from "@/components/seo/source-list";
import type { HubSourceGroup } from "@/lib/seo/hub-figures";

interface HubSourcesProps {
  groups: readonly HubSourceGroup[];
  /** Whose firms the figures are not quotes from, e.g. "Texas" or "each state". */
  scope: string;
}

export function HubSources({ groups, scope }: HubSourcesProps) {
  return (
    <section className="py-8" aria-labelledby="hub-sources">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <h2 id="hub-sources" className="text-xl font-semibold text-slate-900">Sources</h2>
        <MethodNote scope={scope} />
        <SourceList groups={groups} />
      </div>
    </section>
  );
}
