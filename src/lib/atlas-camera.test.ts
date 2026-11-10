import { describe, expect, it } from "vitest";
import { ATLAS_BOUNDS, defaultAtlasTransform, shouldFocusSelection } from "./atlas-camera";

describe("atlas camera commands", () => {
  it("disabling automatic focus prevents selection movement", () => {
    expect(shouldFocusSelection(null, "P021", false)).toBe(false);
    expect(shouldFocusSelection(null, "P021", true)).toBe(true);
  });
  it("timeline restoration of the same selection does not move the camera", () => {
    expect(shouldFocusSelection("P021", "P021", true)).toBe(false);
    expect(shouldFocusSelection("P021", null, true)).toBe(false);
  });
  it("reset fits the default atlas extent clear of panels", () => {
    expect(ATLAS_BOUNDS).toEqual([[0, 22], [145, 52]]);
    const t = defaultAtlasTransform([0, 100], [500, 0], { width: 1000, height: 800 }, { left: 300, right: 0, top: 40, bottom: 160 });
    expect(t.k).toBe(1.32);
    expect(250 * t.k + t.x).toBe(650);
    expect(50 * t.k + t.y).toBe(340);
  });
});