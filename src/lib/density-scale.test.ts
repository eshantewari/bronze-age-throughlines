import { describe, expect, it } from "vitest";
import { DENSITY_POPULATION_MULTIPLIER, scaledDensityRadius } from "./density-scale";

describe("population dot scale", () => {
  it("represents ten times the population per unit area", () => {
    expect(DENSITY_POPULATION_MULTIPLIER).toBe(10);
    for (const radius of [1.8, 5, 18]) {
      expect(scaledDensityRadius(radius) ** 2 / radius ** 2).toBeCloseTo(1 / 10, 12);
    }
  });
});