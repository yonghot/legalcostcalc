interface MethodNoteProps {
  scope?: string;
  /** false where the page shows single medians instead of low-to-high ranges. */
  ranges?: boolean;
  className?: string;
}

export function MethodNote({ scope = "each state", ranges = true, className }: MethodNoteProps) {
  return (
    <p className={className ?? "mt-3 text-sm leading-relaxed text-slate-600"}>
      {`Figures here are estimates modeled from published national fee guides and rate surveys. They are ${
        ranges ? "shown as ranges and are " : ""
      }not quotes from firms in ${scope}.`}
    </p>
  );
}
