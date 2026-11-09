import { describe, expect, it } from "vitest";
import { selectionTransform } from "./svg-atlas";

describe("SVG fallback selection", () => {
  it("preserves zoom while placing a selected marker clear of mobile panels", () => {
    const result = selectionTransform({ x: 0, y: 0, k: 3 }, [100, 100],
      { width: 393, height: 593 }, { left: 0, right: 0, top: 156, bottom: 296 });
    expect(result.k).toBe(3);
    expect(100 * result.k + result.x).toBe(196.5);
    expect(100 * result.k + result.y).toBe(226.5);
  });
});