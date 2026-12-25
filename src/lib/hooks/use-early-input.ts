"use client";

import { useEffect, useRef, type RefObject } from "react";

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type Named = { id: string; name: string; type: string };
const fieldsIn = (root: ParentNode) => [...root.querySelectorAll<Control>("input, select, textarea")];
// useId() gives a rebuilt page other ids than the server's; only the part written by hand stays the same.
const byHand = (id: string) => id.replace(/^(?:_[rR]_\w*?_|:[rR]\w*:|«[rR]\w*»)/, "");
// A box is never ticked by its position alone: it could be a consent. Give every checkbox and radio its own id or name.
const keyOf = (el: Named) =>
  byHand(el.id) || byHand(el.name) || (el.type === "checkbox" || el.type === "radio" ? "" : el.type);

/** The field with the same id, name or type that has the same place among its namesakes. None if their number changed: the place would point at a neighbour. */
export function sameField<T extends Named>(el: T, now: readonly T[], before: readonly T[]): T | undefined {
  const [here, old] = [now, before].map((list) => list.filter((x) => keyOf(x) === keyOf(el))) as [T[], T[]];
  return keyOf(el) && old.length === here.length ? old[here.indexOf(el)] : undefined;
}

let loaded = false;

// Safari resets a form with autocomplete="off" when it brings the page back whole. No earlier than this: Chrome may still fill fields in after load.
if (typeof window !== "undefined")
  window.addEventListener?.("pagehide", () => document.querySelectorAll('form[autocomplete="off"]').forEach((f) => f.removeAttribute("autocomplete")));

/** What a visitor types, picks or ticks before hydration fires no React event, and the next render overwrites it. */
export function useEarlyInput(container: RefObject<HTMLElement | null>): void {
  const served = useRef<{ path: string; fields: Control[]; focused: Element | null } | null>(null);
  // Must run while rendering: if the ad script changed <head> first, React drops the server's page (error 418) and only these nodes still hold what was entered.
  if (served.current === null) {
    served.current =
      typeof document === "undefined" || loaded
        ? { path: "", fields: [], focused: null }
        : { path: location.pathname, fields: fieldsIn(document), focused: document.activeElement };
  }
  useEffect(() => {
    const { path, fields, focused } = served.current!;
    served.current = { path: "", fields: [], focused: null };
    loaded = true;
    // Opened through a link: these fields belong to the page the visitor left.
    if (path !== location.pathname) return;
    const now = fieldsIn(document);
    for (const el of container.current ? fieldsIn(container.current) : []) {
      const old = sameField(el, now, fields);
      if (!old) continue;
      if (old !== el && old === focused) el.focus({ preventScroll: true });
      if (old instanceof HTMLSelectElement) {
        if (old.selectedOptions[0]?.hasAttribute("selected") === false) {
          el.value = old.value;
          el.dispatchEvent(new Event("change", { bubbles: true }));
        }
      } else if (old.type === "checkbox" || old.type === "radio") {
        if ((old as HTMLInputElement).checked && !(old as HTMLInputElement).defaultChecked) {
          (el as HTMLInputElement).checked = false;
          el.click();
        }
      } else if (old.value !== old.defaultValue) {
        const typed = old.value;
        el.value = (el as HTMLInputElement).defaultValue;
        // The prototype's setter skips React's value tracker, so React sees the event as a change.
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")!.set!.call(el, typed);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
  }, [container]);
}
