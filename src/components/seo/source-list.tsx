import type { HubSourceGroup } from "@/lib/seo/hub-figures";
import { FOCUS_RING } from "@/lib/utils/styles";

export function SourceList({ groups }: { groups: readonly HubSourceGroup[] }) {
  return (
    <dl className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
      {groups.map((group) => (
        <div key={group.label}>
          <dt className="inline font-medium text-slate-800">{group.label}: </dt>
          <dd className="inline">
            {group.links.map(({ url, label }, i) => (
              <span key={url}>
                {i > 0 && ", "}
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`break-words text-teal-700 underline hover:text-teal-800 ${FOCUS_RING} rounded-sm`}
                >
                  {label}
                </a>
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
