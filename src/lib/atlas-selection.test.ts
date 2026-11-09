import { describe, expect, it } from "vitest";
import { activeAtlasSelection } from "./atlas-selection";

describe("remembered atlas selection", () => {
  it("hides and restores the most recently selected marker as its time window changes", () => {
    const remembered = "S010";
    expect(activeAtlasSelection(remembered, new Set(["S010"]))).toBe("S010");
    expect(activeAtlasSelection(remembered, new Set(["A001"]))).toBeUndefined();
    expect(activeAtlasSelection(remembered, new Set(["S010", "A001"]))).toBe("S010");
  });

  it("uses a replacement selection rather than restoring an older marker", () => {
    expect(activeAtlasSelection("A001", new Set(["S010", "A001"]))).toBe("A001");
  });

  it("does not reopen explicitly dismissed details", () => {
    expect(activeAtlasSelection(undefined, new Set(["S010"]))).toBeUndefined();
  });
});