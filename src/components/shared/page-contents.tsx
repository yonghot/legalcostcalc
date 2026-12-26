import { STANDALONE_LINK } from "@/lib/utils/styles";

export interface PageContentsItem {
  /** The id of an element on the same page. */
  id: string;
  label: string;
}

interface PageContentsProps {
  items: readonly PageContentsItem[];
  className?: string;
}

export function PageContents({ items, className }: PageContentsProps) {
  if (items.length === 0) return null;
  return (
    <nav aria-labelledby="page-contents" data-visit-section="page-contents" className={className}>
      <p id="page-contents" className="text-base font-semibold text-slate-900">
        On this page
      </p>
      <ul className="mt-1">
        {items.slice(0, 7).map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`} className={STANDALONE_LINK}>
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
