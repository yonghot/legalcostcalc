import { MethodNote } from "@/components/seo/method-note";
import { SourceList } from "@/components/seo/source-list";
import { Section } from "@/components/shared/section";
import type { HubSourceGroup } from "@/lib/seo/hub-figures";

interface HubSourcesProps {
  groups: readonly HubSourceGroup[];
  /** Whose firms the figures are not quotes from, e.g. "Texas" or "each state". */
  scope: string;
  ranges?: boolean;
}

export function HubSources({ groups, scope, ranges }: HubSourcesProps) {
  return (
    <Section id="hub-sources" heading="Sources">
      <div className="max-w-read">
        <MethodNote scope={scope} ranges={ranges} />
        <SourceList groups={groups} />
      </div>
    </Section>
  );
}
