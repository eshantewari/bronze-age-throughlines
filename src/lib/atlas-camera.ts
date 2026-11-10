/** Default visualization extent, not historical borders. */
export const ATLAS_BOUNDS: [[number, number], [number, number]] = [[0, 22], [145, 52]];
export const CAMERA_DURATION_MS = 600;

export function shouldFocusSelection(previous: string | null, selected: string | null, enabled: boolean) {
  return enabled && selected !== null && selected !== previous;
}

/** Fit projected default bounds to the unobscured SVG viewport. */
export function defaultAtlasTransform(a: [number, number], b: [number, number], size: { width: number; height: number }, insets: { left: number; right: number; top: number; bottom: number }) {
  const width = Math.max(60, size.width - insets.left - insets.right - 40);
  const height = Math.max(60, size.height - insets.top - insets.bottom - 40);
  const k = Math.max(0.6, Math.min(16, width / Math.max(1, Math.abs(b[0] - a[0])), height / Math.max(1, Math.abs(b[1] - a[1]))));
  return { k, x: (size.width + insets.left - insets.right) / 2 - (a[0] + b[0]) / 2 * k, y: (size.height + insets.top - insets.bottom) / 2 - (a[1] + b[1]) / 2 * k };
}