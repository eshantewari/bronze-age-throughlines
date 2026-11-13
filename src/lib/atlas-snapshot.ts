import type { Filters, LayerVisibility } from "@/lib/entities";
import type { HistorySpeed, TimelineMode } from "@/lib/history-playback";

/** In-memory atlas state kept across SPA navigation (e.g. into Living History and back). */
export interface AtlasSnapshot {
  filters?: Filters;
  layers?: LayerVisibility;
  playback?: { mode: TimelineMode; year: number; speed: HistorySpeed };
  camera?: { center: [number, number]; zoom: number };
}
export const atlasSnapshot: AtlasSnapshot = {};
