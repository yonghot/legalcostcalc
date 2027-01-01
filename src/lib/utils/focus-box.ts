/** Focus alone scrolls a box only into the window, where the sticky header can still cover it and the message under it can stay below the edge. */
export function focusBox(id: string | undefined): void {
  const box = id ? document.getElementById(id) : null;
  if (!box) return;
  box.focus({ preventScroll: true });
  const { top, bottom } = box.getBoundingClientRect();
  if (top < 96 || bottom > window.innerHeight - 64) box.scrollIntoView({ behavior: "instant", block: "center" });
}
