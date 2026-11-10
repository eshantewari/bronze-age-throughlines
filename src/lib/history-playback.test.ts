import { describe, expect, it } from "vitest";
import { historyYearAfter, HISTORY_SPEEDS } from "./history-playback";

describe("historical playback clock", () => {
  it("runs from 3300 to 500 BCE in 60 seconds without looping", () => {
    expect(historyYearAfter(3300, 0, 1)).toBe(3300);
    expect(historyYearAfter(3300, 30_000, 1)).toBe(1900);
    expect(historyYearAfter(3300, 60_000, 1)).toBe(500);
    expect(historyYearAfter(3300, 90_000, 1)).toBe(500);
  });
  it.each(HISTORY_SPEEDS)("supports %sx speed", (speed) => {
    expect(historyYearAfter(3300, 60_000 / speed, speed)).toBe(500);
    expect(historyYearAfter(3300, 30_000 / speed, speed)).toBe(1900);
  });
  it("resumes from the scrubbed year rather than restarting", () => {
    expect(historyYearAfter(1900, 15_000, 1)).toBe(1200);
  });
});