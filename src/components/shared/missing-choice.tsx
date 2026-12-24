/** Stands right under the list it is about: the button that was pressed is at the end of the form, often at the edge of a phone screen. */
export function MissingChoice({ id, children }: { id: string; children: string }) {
  return (
    <p id={`${id}-missing`} role="alert" className="text-sm font-medium text-red-700">
      {children}
    </p>
  );
}

export const missingProps = (id: string, missing: boolean) =>
  missing ? { "aria-invalid": true, "aria-describedby": `${id}-missing` } : {};
