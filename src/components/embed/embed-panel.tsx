import Link from "next/link";
import { Section } from "@/components/shared/section";
import { TEXT_LINK } from "@/lib/utils/styles";

interface EmbedPanelProps {
  embedPath: string;
  label: string;
}

export function EmbedPanel({ embedPath, label }: EmbedPanelProps) {
  return (
    <Section id="embed-this" heading="Embed this calculator">
      <p className="max-w-read text-base text-slate-700">
        Want the {label} on your own site? The{" "}
        <Link href="/embed" className={TEXT_LINK}>
          embed page
        </Link>{" "}
        has the copy-and-paste code and a source-attribution link. For this page, use the address{" "}
        <code className="[overflow-wrap:anywhere]">{embedPath}</code>.
      </p>
    </Section>
  );
}
