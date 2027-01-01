"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

const kept = new Map<string, unknown>();

/** Called from effects and clicks only, so the server never keeps one visitor's choices for the next. */
export function remember(key: string, value: unknown): void {
  kept.set(key, value);
}

export const recall = (key: string): unknown => kept.get(key);

export function forgetKept(): void {
  kept.clear();
}

/** useState that a link and Back do not reset. Sensitive site: in memory for the visit, never in storage or in the address. */
export function useKept<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => (kept.has(key) ? (kept.get(key) as T) : initial));
  useEffect(() => remember(key, value), [key, value]);
  return [value, setValue];
}
