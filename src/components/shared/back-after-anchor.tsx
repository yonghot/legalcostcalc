"use client";

import { useEffect } from "react";

// A plain #link makes a history entry without Next's state, and Back to it changes the address but not the page. replaceState has Next fill it in.
export function completeHistoryEntry() {
  if (!window.history.state) window.history.replaceState(null, "", window.location.href);
}

export function BackAfterAnchor() {
  useEffect(() => {
    window.addEventListener("hashchange", completeHistoryEntry);
    return () => window.removeEventListener("hashchange", completeHistoryEntry);
  }, []);
  return null;
}
