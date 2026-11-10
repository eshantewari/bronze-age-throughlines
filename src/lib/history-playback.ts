export const HISTORY_START = 3300;
export const HISTORY_END = 500;
export const HISTORY_DURATION_MS = 60_000;
export const HISTORY_SPEEDS = [0.5, 1, 2, 4] as const;
export type HistorySpeed = (typeof HISTORY_SPEEDS)[number];
export type TimelineMode = "range" | "history";

export function clampHistoryYear(year: number): number {
  return Math.max(HISTORY_END, Math.min(HISTORY_START, year));
}

/** Elapsed time, not frame count, determines the positive BCE cursor. */
export function historyYearAfter(start: number, elapsedMs: number, speed: HistorySpeed): number {
  return clampHistoryYear(start - Math.max(0, elapsedMs) * speed * (HISTORY_START - HISTORY_END) / HISTORY_DURATION_MS);
}