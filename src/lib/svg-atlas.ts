import type { Entity } from "./entities";
import { entityAnchor } from "./entities";

export function groupAtlasAnchors(entities: Entity[]) {
  const groups = new Map<string, { anchor: [number, number]; entities: Entity[] }>();
  for (const entity of entities) {
    const anchor = entityAnchor(entity);
    if (!anchor) continue;
    const key = anchor.map((n) => n.toFixed(3)).join(",");
    const group = groups.get(key) ?? { anchor, entities: [] };
    group.entities.push(entity);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** Selection pans inside measured panels without changing scale. */
export function selectionTransform(
  transform: { x: number; y: number; k: number }, point: [number, number],
  size: { width: number; height: number },
  insets: { left: number; right: number; top: number; bottom: number },
) {
  return {
    k: transform.k,
    x: (size.width + insets.left - insets.right) / 2 - point[0] * transform.k,
    y: (size.height + insets.top - insets.bottom) / 2 - point[1] * transform.k,
  };
}

export function schematicCurve(a: [number, number], b: [number, number], bend = 0.15) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return `M ${a[0]},${a[1]} Q ${(a[0] + b[0]) / 2 - dy * bend},${(a[1] + b[1]) / 2 + dx * bend} ${b[0]},${b[1]}`;
}