"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import { forgetWhenClearedElsewhere, onDataCleared } from "@/lib/hooks/use-calculator-persistence";

/** "Clear my data" also empties the screen: the page is built anew, every calculator from its example. */
export function StartsOverOnClear({ children }: { children: ReactNode }) {
  const [times, setTimes] = useState(0);
  useEffect(() => {
    const stop = onDataCleared(() => setTimes((n) => n + 1));
    const stopWatching = forgetWhenClearedElsewhere();
    return () => {
      stop();
      stopWatching();
    };
  }, []);
  return <Fragment key={times}>{children}</Fragment>;
}
