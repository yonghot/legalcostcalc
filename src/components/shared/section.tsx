import type { ReactNode } from "react";

interface SectionProps {
  heading: ReactNode;
  id?: string;
  children: ReactNode;
  className?: string;
}

/** A block of a page: 64px above it, 12px from its heading to its text, no box. */
export function Section({ heading, id, children, className }: SectionProps) {
  return (
    <section id={id} className={`mt-16 scroll-mt-20 ${className ?? ""}`}>
      <h2 className="text-2xl font-bold text-slate-900">{heading}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}
