/** Ten times as much population per unit of dot area; source estimates stay intact. */
export const DENSITY_POPULATION_MULTIPLIER = 10;
export const DENSITY_RADIUS_SCALE = 1 / Math.sqrt(DENSITY_POPULATION_MULTIPLIER);

export function scaledDensityRadius(previousRadius: number): number {
  return previousRadius * DENSITY_RADIUS_SCALE;
}