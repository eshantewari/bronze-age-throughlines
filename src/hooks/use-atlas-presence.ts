import { useEffect, useRef, useState } from "react";

export const ATLAS_FADE_MS = 350;
export interface AtlasPresence<T> { item: T; opacity: number; active: boolean }

/** Only changed membership animates; stable records do not rerender map sources every year. */
export function useAtlasPresence<T extends { id: string | number }>(items: T[], reducedMotion: boolean): AtlasPresence<T>[] {
  const signature = items.map(item => item.id).join("|");
  const [records, setRecords] = useState<AtlasPresence<T>[]>(() => items.map(item => ({ item, opacity: 1, active: true })));
  const current = useRef(records);
  const incoming = useRef(items);
  incoming.current = items;
  useEffect(() => {
    const next = incoming.current;
    if (current.current.length === next.length && current.current.every((record, index) => record.active && record.opacity === 1 && record.item.id === next[index]?.id)) return;
    if (reducedMotion) {
      current.current = next.map(item => ({ item, opacity: 1, active: true }));
      setRecords(current.current);
      return;
    }
    const ids = new Set(next.map(item => item.id));
    const old = new Map(current.current.map(record => [record.item.id, record]));
    const start = next.map(item => ({ item, opacity: old.get(item.id)?.opacity ?? 0, active: true }));
    for (const record of current.current) if (!ids.has(record.item.id)) start.push({ ...record, active: false });
    const began = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - began) / ATLAS_FADE_MS);
      current.current = start.map(record => ({ ...record, opacity: record.opacity + ((record.active ? 1 : 0) - record.opacity) * progress }))
        .filter(record => record.active || progress < 1);
      setRecords(current.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // Membership, not incoming array identity, controls transitions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, reducedMotion]);
  return records;
}