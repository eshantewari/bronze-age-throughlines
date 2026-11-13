import { atlasSnapshot } from "@/lib/atlas-snapshot";
import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useAtlasPresence, ATLAS_FADE_MS } from "@/hooks/use-atlas-presence";
import { ATLAS_BOUNDS, CAMERA_DURATION_MS, shouldFocusSelection } from "@/lib/atlas-camera";
import { DENSITY_RADIUS_SCALE } from "@/lib/density-scale";
import {
  ENTITY_TYPE_LABEL,
  EVIDENCE_LABEL,
  entityAnchor,
  formatBce,
  type ContactView,
  type Entity,
  type LayerVisibility,
  type Movement,
  type RelationshipView,
} from "@/lib/entities";

interface Props {
  onUnavailable: () => void;
  reducedMotion: boolean;
  autoFocus: boolean;
  resetView: number;
  entities: Entity[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Right-hand padding (px) to keep the selection clear of the drawer. */
  rightInset: number;
  leftInset: number;
  topInset: number;
  bottomInset: number;
  /** All entities, used to locate relationship and contact endpoints. */
  allEntities: Entity[];
  /** Movements already filtered to the timeline window. */
  movements: Movement[];
  /** Relationships of the selected entity (from relationship_assertions only). */
  relationships: RelationshipView[];
  /** Contact assertions already filtered to the timeline window. */
  contacts: ContactView[];
  layers: LayerVisibility;
  /** GeoJSON URL of the active HYDE density snapshot, or null when the layer is off. */
  densityUrl: string | null;
}

const EVIDENCE_COLOR_TOKEN: Record<string, string> = {
  green: "--map-movement-strong", yellow: "--map-movement-debated",
  red: "--map-movement-weak", none: "--map-movement-none",
};

/** Mapbox requires RGB colors; resolve the shared OKLCH design tokens in the browser. */
function themeColor(token: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d");
  if (!context) return "transparent";
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}
const EVIDENCE_ALPHA: Record<string, number> = { green: 1, yellow: 0.72, red: 0.5, none: 0.5 };

type LngLat = [number, number];

/** Gentle quadratic curve between two approximate anchors. */
function curve(a: LngLat, b: LngLat, bend = 0.18, steps = 40): LngLat[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const c: LngLat = [(a[0] + b[0]) / 2 - dy * bend, (a[1] + b[1]) / 2 + dx * bend];
  const pts: LngLat[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return pts;
}

function arrowHead(map: mapboxgl.Map, pts: LngLat[], size: number): LngLat[] {
  const tip = pts.at(-1);
  const prev = pts.at(-4);
  const start = pts[0];
  if (!tip || !prev || !start) return [];
  const t = map.project(tip);
  const p = map.project(prev);
  const a = map.project(start);
  // Movement strokes use pixels, so heads must use pixels too, not degrees.
  const length = Math.min(size, Math.hypot(t.x - a.x, t.y - a.y) * 0.2);
  const ang = Math.atan2(t.y - p.y, t.x - p.x);
  const back: [number, number] = [t.x - Math.cos(ang) * length, t.y - Math.sin(ang) * length];
  const width = length * 0.55;
  const left = map.unproject([back[0] + Math.cos(ang + Math.PI / 2) * width, back[1] + Math.sin(ang + Math.PI / 2) * width]);
  const right = map.unproject([back[0] + Math.cos(ang - Math.PI / 2) * width, back[1] + Math.sin(ang - Math.PI / 2) * width]);
  return [tip, [left.lng, left.lat], [right.lng, right.lat], tip];
}

const STYLE_PAINT: Record<string, { width: number; blur: number; alpha: number }> = {
  solid_arrow: { width: 9, blur: 1, alpha: 0.42 },
  soft_arrow: { width: 20, blur: 8, alpha: 0.55 },
  dashed_arrow: { width: 3, blur: 0, alpha: 0.75 },
  dotted_arrow: { width: 3.5, blur: 0, alpha: 0.75 },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Feature = any;
const EMPTY: { type: "FeatureCollection"; features: Feature[] } = { type: "FeatureCollection", features: [] };

const INITIAL_BOUNDS = ATLAS_BOUNDS;
/** Below this zoom, co-located entities collapse into a countable cluster dot. */
const CLUSTER_ZOOM = 3.4;
/** Fan radius grows with group size so fanned marks stay separable. */
const fanRadius = (n: number) => Math.min(14 + n * 5, 56);

function escape(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
}

function tune(map: mapboxgl.Map) {
  const style = map.getStyle();
  for (const layer of style.layers ?? []) {
    const id = layer.id;
    try {
      if (layer.type === "background") map.setPaintProperty(id, "background-color", themeColor("--map-land"));
      if (layer.type === "fill" && id.includes("water")) map.setPaintProperty(id, "fill-color", themeColor("--map-water"));
      if (layer.type === "fill" && (id.includes("land") || id.includes("national-park")))
        {
          map.setPaintProperty(id, "fill-color", themeColor("--map-earth"));
          map.setPaintProperty(id, "fill-opacity", 0.16);
        }
      if (layer.type === "line" && id.includes("admin") && id.includes("bg")) {
        map.setLayoutProperty(id, "visibility", "none");
      } else if (layer.type === "line" && id.includes("admin")) {
        map.setPaintProperty(id, "line-opacity", 0.18);
        map.setPaintProperty(id, "line-color", themeColor("--map-border"));
      }
      if (layer.type === "line" && (id.includes("road") || id.includes("rail"))) map.setLayoutProperty(id, "visibility", "none");
      if (layer.type === "symbol") {
        if (id.includes("road") || id.includes("poi") || id.includes("transit") || id.includes("airport"))
          map.setLayoutProperty(id, "visibility", "none");
        else {
          map.setPaintProperty(id, "text-opacity", id.includes("water") ? 0.55 : 0.27);
          map.setPaintProperty(id, "text-color", themeColor(id.includes("water") ? "--map-water-label" : "--map-label"));
          map.setPaintProperty(id, "text-halo-color", themeColor(id.includes("water") ? "--map-water" : "--map-land"));
        }
      }
    } catch {
      /* layer lacks property */
    }
  }
}

export default function AtlasMap({
  onUnavailable,
  reducedMotion,
  autoFocus,
  resetView,
  entities,
  selectedId,
  onSelect,
  rightInset,
  leftInset,
  topInset,
  bottomInset,
  allEntities,
  movements,
  relationships,
  contacts,
  layers,
  densityUrl,
}: Props) {
  const movementPresence = useAtlasPresence(movements, reducedMotion);
  const contactPresence = useAtlasPresence(contacts, reducedMotion);
  const relationshipPresence = useAtlasPresence(relationships, reducedMotion);
  const entityMembership = entities.map(e => e.id).join("|");
  const [ready, setReady] = useState(false);
  const [zoomedIn, setZoomedIn] = useState(false);
  const dataRef = useRef({ movements, relationships, contacts });
  dataRef.current = { movements, relationships, contacts };
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<{ entityId: string; marker: mapboxgl.Marker; el: HTMLElement }[]>([]);
  const labelRef = useRef<mapboxgl.Marker | null>(null);
  const hoverPopupRef = useRef<mapboxgl.Popup | null>(null);
  const assertionPopupRef = useRef<mapboxgl.Popup | null>(null);
  const selectedIdRef = useRef(selectedId);
  const clickedAnchorRef = useRef<{ id: string; anchor: LngLat; offset: [number, number] } | null>(null);
  selectedIdRef.current = selectedId;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onUnavailableRef = useRef(onUnavailable);
  onUnavailableRef.current = onUnavailable;

  useEffect(() => {
    const token = import.meta.env["VITE_LOVABLE_CONNECTOR_MAPBOX_PUBLIC_TOKEN"] as string | undefined;
    if (!container.current) return;
    if (!token || !mapboxgl.supported()) {
      onUnavailableRef.current();
      return;
    }
    mapboxgl.accessToken = token;
    let map: mapboxgl.Map;
    try {
      map = new mapboxgl.Map({
      container: container.current,
      style: "mapbox://styles/mapbox/light-v11",
      ...(atlasSnapshot.camera ? { center: atlasSnapshot.camera.center, zoom: atlasSnapshot.camera.zoom } : {
        bounds: INITIAL_BOUNDS,
        fitBoundsOptions: { padding: { top: 40, left: 340, right: 40, bottom: 160 } },
      }),
      projection: "mercator",
      attributionControl: true,
      dragRotate: false,
      pitchWithRotate: false,
      minZoom: 1.5,
      maxZoom: 7,
      });
    } catch {
      // Restricted browsers can report support but still refuse context creation.
      onUnavailableRef.current();
      return;
    }
    map.on("webglcontextlost", () => onUnavailableRef.current());
    map.touchZoomRotate.disableRotation();
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
    map.on("style.load", () => tune(map));
    const syncZoom = () => setZoomedIn(map.getZoom() >= CLUSTER_ZOOM);
    map.on("zoomend", syncZoom);
    map.on("load", () => {
      // Density backdrop first: it must sit below every other atlas layer.
      map.addSource("density", { type: "geojson", data: EMPTY as Feature });
      map.addLayer({
        id: "density",
        type: "circle",
        source: "density",
        layout: { visibility: "none" },
        // Skip effectively empty cells so a minimum dot size doesn't paint deserts.
        filter: [">=", ["get", "population_density"], 0.1],
        paint: {
          "circle-color": themeColor("--map-density"),
          // Reduce area tenfold without changing the underlying HYDE estimates.
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            1.5, ["*", ["+", ["get", "visual_weight"], 1.8], 0.9 * DENSITY_RADIUS_SCALE],
            7, ["*", ["+", ["get", "visual_weight"], 1.8], 2.6 * DENSITY_RADIUS_SCALE],
          ],
          "circle-opacity": 0.55,
          "circle-blur": 0.1,
        },
      });
      const densityPopup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, className: "tl-popup", offset: 10 });
      map.on("mousemove", "density", (e) => {
        const f = e.features?.[0] as unknown as { properties?: Record<string, unknown> } | undefined;
        const p = f?.properties as { population_density?: number; year_bce?: number } | undefined;
        if (!p) return;
        densityPopup
          .setLngLat(e.lngLat)
          .setHTML(
            `<div class="tl-pop-type">Modeled estimate · HYDE 3.2.1</div>` +
            `<div class="tl-pop-name">≈ ${Number(p.population_density ?? 0).toFixed(1)} people/km²</div>` +
            `<div class="tl-pop-meta">${p.year_bce} BCE snapshot</div>`,
          )
          .addTo(map);
      });
      map.on("mouseleave", "density", () => densityPopup.remove());
      map.addSource("contacts", { type: "geojson", data: EMPTY as Feature });
      map.addSource("rels", { type: "geojson", data: EMPTY as Feature });
      map.addSource("moves", { type: "geojson", data: EMPTY as Feature });
      map.addSource("heads", { type: "geojson", data: EMPTY as Feature });
      // Contact corridors: broad soft undirected band, no arrowheads, ever.
      // Military contact gets a slightly sharper double-edge casing; everything
      // else stays diffuse. Opacity carries evidence/confidence, set per feature.
      map.addLayer({
        id: "contact-band",
        type: "line",
        source: "contacts",
        layout: { "line-cap": "round" },
        paint: {
          "line-color": themeColor("--map-contact"),
          "line-width": ["get", "bandWidth"],
          "line-blur": 6,
          "line-opacity": ["get", "bandOpacity"],
        } as any, // eslint-disable-line @typescript-eslint/no-explicit-any
      });
      map.addLayer({
        id: "contact-casing",
        type: "line",
        source: "contacts",
        filter: ["==", ["get", "family"], "military_contact"],
        layout: { "line-cap": "round" },
        paint: {
          "line-color": themeColor("--map-contact-core"),
          "line-width": ["+", ["get", "bandWidth"], 3],
          "line-blur": 0,
          "line-opacity": ["*", ["get", "bandOpacity"], 0.35],
        } as any, // eslint-disable-line @typescript-eslint/no-explicit-any
      });
      map.addLayer({
        id: "contact-core",
        type: "line",
        source: "contacts",
        layout: { "line-cap": "round" },
        paint: {
          "line-color": themeColor("--map-contact-core"),
          "line-width": 1.4,
          "line-opacity": ["get", "coreOpacity"],
        } as any, // eslint-disable-line @typescript-eslint/no-explicit-any
      });
      map.addLayer({
        id: "contact-hit",
        type: "line",
        source: "contacts",
        paint: { "line-color": themeColor("--map-relationship"), "line-width": 18, "line-opacity": 0 },
      });
      // Relationship links: hairline, neutral, no arrowheads — subordinate to movement.
      map.addLayer({
        id: "rel-line",
        type: "line",
        source: "rels",
        layout: { "line-cap": "round" },
        paint: { "line-color": themeColor("--map-relationship"), "line-width": 1.3, "line-opacity": ["*", 0.75, ["get", "fade"]] },
      });
      map.addLayer({
        id: "rel-hit",
        type: "line",
        source: "rels",
        paint: { "line-color": themeColor("--map-relationship"), "line-width": 14, "line-opacity": 0 },
      });
      const common = {
        "line-color": ["get", "color"],
        "line-width": ["get", "width"],
        "line-blur": ["get", "blur"],
        "line-opacity": ["get", "opacity"],
      };
      map.addLayer({
        id: "move-corridor",
        type: "line",
        source: "moves",
        filter: ["in", ["get", "style"], ["literal", ["solid_arrow", "soft_arrow"]]],
        layout: { "line-cap": "round" },
        paint: { ...common } as any, // eslint-disable-line @typescript-eslint/no-explicit-any
      });
      map.addLayer({
        id: "move-dashed",
        type: "line",
        source: "moves",
        filter: ["==", ["get", "style"], "dashed_arrow"],
        paint: { ...common, "line-dasharray": [2.5, 2] } as any, // eslint-disable-line @typescript-eslint/no-explicit-any
      });
      map.addLayer({
        id: "move-dotted",
        type: "line",
        source: "moves",
        filter: ["==", ["get", "style"], "dotted_arrow"],
        layout: { "line-cap": "round" },
        paint: { ...common, "line-dasharray": [0.1, 2.2] } as any, // eslint-disable-line @typescript-eslint/no-explicit-any
      });
      map.addLayer({
        id: "move-head",
        type: "fill",
        source: "heads",
        paint: { "fill-color": ["get", "color"], "fill-opacity": ["get", "opacity"] },
      });
      map.addLayer({
        id: "move-hit",
        type: "line",
        source: "moves",
        paint: { "line-color": themeColor("--map-relationship"), "line-width": 18, "line-opacity": 0 },
      });

      const pop = new mapboxgl.Popup({ closeButton: true, closeOnClick: true, offset: 8, className: "tl-popup", maxWidth: "280px" });
      assertionPopupRef.current = pop;
      map.on("click", "move-hit", (ev) => {
        const id = (ev.features?.[0] as Feature)?.properties?.["id"];
        const m = dataRef.current.movements.find((x) => x.id === id);
        if (!m) return;
        pop
          .setLngLat(ev.lngLat)
          .setHTML(
            `<div class="tl-pop-type">${escape(m.type_label)} · schematic</div>
             <div class="tl-pop-name">${escape(m.origin?.name ?? "?")} → ${escape(m.destination?.name ?? "?")}</div>
             <div class="tl-pop-meta">${formatBce(m.start_year_bce, m.end_year_bce)}${m.evidence_quality ? ` · ${EVIDENCE_LABEL[m.evidence_quality]}` : ""}${m.provenance_confidence ? ` · ${m.provenance_confidence} confidence` : ""}</div>
             ${m.qualification ? `<div class="tl-pop-meta" style="margin-top:4px">${escape(m.qualification)}</div>` : ""}`,
          )
          .addTo(map);
        onSelectRef.current(m.entity_id);
      });
      map.on("click", "contact-hit", (ev) => {
        const id = (ev.features?.[0] as Feature)?.properties?.["id"];
        const c = dataRef.current.contacts.find((x) => x.id === id);
        if (!c) return;
        pop
          .setLngLat(ev.lngLat)
          .setHTML(
            `<div class="tl-pop-type">Contact · ${escape(c.label)}</div>
             <div class="tl-pop-name">${escape(c.a.canonical_name)} ↔ ${escape(c.b.canonical_name)}</div>
             <div class="tl-pop-meta">${formatBce(c.start_year_bce, c.end_year_bce)}${c.evidence_quality ? ` · ${EVIDENCE_LABEL[c.evidence_quality]}` : ""}${c.provenance_confidence ? ` · ${c.provenance_confidence} confidence` : ""}</div>
             ${c.qualification ? `<div class="tl-pop-meta" style="margin-top:4px">${escape(c.qualification)}</div>` : ""}
             <div class="tl-pop-meta" style="margin-top:4px;font-style:italic">Contact does not imply migration.</div>`,
          )
          .addTo(map);
      });
      map.on("click", "rel-hit", (ev) => {
        const id = (ev.features?.[0] as Feature)?.properties?.["id"];
        const r = dataRef.current.relationships.find((x) => x.id === id);
        if (!r) return;
        pop
          .setLngLat(ev.lngLat)
          .setHTML(
            `<div class="tl-pop-type">Relationship · ${escape(r.label)}</div>
             <div class="tl-pop-name">${escape(r.other.canonical_name)}</div>
             <div class="tl-pop-meta">${formatBce(r.start_year_bce, r.end_year_bce)}${r.evidence_quality ? ` · ${EVIDENCE_LABEL[r.evidence_quality]}` : ""}${r.provenance_confidence ? ` · ${r.provenance_confidence} confidence` : ""}</div>
             ${r.qualification ? `<div class="tl-pop-meta" style="margin-top:4px">${escape(r.qualification)}</div>` : ""}`,
          )
          .addTo(map);
      });
      for (const l of ["move-hit", "rel-hit", "contact-hit"]) {
        map.on("mouseenter", l, () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", l, () => (map.getCanvas().style.cursor = ""));
      }
      syncZoom();
      setReady(true);
    });
    mapRef.current = map;
    if (import.meta.env.DEV) (window as unknown as { __tlMap?: mapboxgl.Map }).__tlMap = map;
    return () => {
      const c = map.getCenter();
      atlasSnapshot.camera = { center: [c.lng, c.lat], zoom: map.getZoom() };
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Build marks for currently visible entities. Zoomed out, co-located entities
  // collapse into a cluster dot; zooming in (or clicking a cluster) fans them out.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const previous = new Map(markers.current.map(m => [m.el.dataset["markerKey"], m]));
    markers.current = [];
    const retainMarker = (key: string, entityId: string, el: HTMLElement, anchor: LngLat, offset: [number, number] = [0, 0]) => {
      const existing = previous.get(key);
      if (existing) {
        previous.delete(key);
        existing.marker.setOffset(offset);
        markers.current.push(existing);
        return;
      }
      el.dataset["markerKey"] = key;
      const marker = new mapboxgl.Marker({ element: el, offset }).setLngLat(anchor).addTo(map);
      markers.current.push({ entityId, marker, el });
      if (!reducedMotion && !key.startsWith("cluster:")) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ATLAS_FADE_MS });
        el.querySelector(".tl-mark-shape")?.animate([{ scale: "0.85" }, { scale: "1" }], { duration: ATLAS_FADE_MS });
      }
    };

    const byPlace = new Map<string, { entity: Entity; lat: number; lon: number }[]>();
    for (const e of entities)
      for (const p of e.places) {
        if (p.lat === null || p.lon === null) continue;
        byPlace.set(p.place_id, [...(byPlace.get(p.place_id) ?? []), { entity: e, lat: p.lat, lon: p.lon }]);
      }

    const popup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 14, className: "tl-popup" });
    hoverPopupRef.current = popup;

    for (const [placeId, group] of byPlace) {
      const n = group.length;
      const first = group[0];
      if (!first) continue;
      const { lat, lon } = first;

      if (!zoomedIn && n > 1) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "tl-cluster";
        el.textContent = String(n);
        el.setAttribute("aria-label", `${n} entities at ${first.entity.places.find((p) => p.lat !== null)?.place_name ?? "this region"} — zoom in to explore`);
        el.addEventListener("mouseenter", () => {
          popup
            .setLngLat([lon, lat])
            .setHTML(
              `<div class="tl-pop-name">${n} entities here</div><div class="tl-pop-meta">${group
                .slice(0, 4)
                .map((g) => escape(g.entity.canonical_name))
                .join(", ")}${n > 4 ? "…" : ""}</div><div class="tl-pop-meta">Click to zoom in</div>`,
            )
            .addTo(map);
        });
        el.addEventListener("mouseleave", () => popup.remove());
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          popup.remove();
          map.easeTo({ center: [lon, lat], zoom: CLUSTER_ZOOM + 0.75, duration: 600 });
        });
        const key = `cluster:${placeId}:${group.map(g => g.entity.id).join(",")}`;
        retainMarker(key, `cluster:${group.map(g => g.entity.id).join(",")}`, el, [lon, lat]);
        continue;
      }

      const radius = fanRadius(n);
      group.forEach(({ entity, lat, lon }, i) => {
        const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
        const offset: [number, number] = n > 1 ? [Math.cos(angle) * radius, Math.sin(angle) * radius] : [0, 0];
        const el = document.createElement("button");
        el.type = "button";
        el.className = "tl-mark";
        el.dataset["type"] = entity.entity_type;
        el.dataset["evidence"] = entity.entity_evidence_quality ?? "none";
        el.dataset["scope"] = entity.scope_status ?? "core";
        el.dataset["entity"] = entity.id;
        el.setAttribute("aria-label", `${entity.canonical_name}, ${ENTITY_TYPE_LABEL[entity.entity_type]}`);
        el.innerHTML = '<span class="tl-mark-shape"></span>';
        const html = `<div class="tl-pop-type">${ENTITY_TYPE_LABEL[entity.entity_type]}</div>
          <div class="tl-pop-name">${escape(entity.canonical_name)}</div>
          <div class="tl-pop-meta">${formatBce(entity.start_year_bce, entity.end_year_bce)}${
            entity.entity_evidence_quality ? ` · ${EVIDENCE_LABEL[entity.entity_evidence_quality]}` : ""
          }</div>`;
        el.addEventListener("mouseenter", () => {
          if (!window.matchMedia("(hover: hover)").matches || selectedIdRef.current === entity.id) return;
          popup.setLngLat([lon, lat]).setOffset([offset[0], offset[1] - 12]).setHTML(html).addTo(map);
          document.querySelectorAll(`.tl-mark[data-entity="${entity.id}"]`).forEach((m) => m.classList.add("is-hover"));
        });
        el.addEventListener("mouseleave", () => {
          popup.remove();
          document.querySelectorAll(".tl-mark.is-hover").forEach((m) => m.classList.remove("is-hover"));
        });
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          popup.remove();
          assertionPopupRef.current?.remove();
          document.querySelectorAll(".tl-mark.is-hover").forEach((m) => m.classList.remove("is-hover"));
          clickedAnchorRef.current = { id: entity.id, anchor: [lon, lat], offset };
          onSelectRef.current(entity.id);
        });
        retainMarker(`${placeId}:${entity.id}`, entity.id, el, [lon, lat], offset);
      });
    }
    for (const { marker, el } of previous.values()) {
      // Exiting records are immediately non-interactive and never regain eligibility.
      el.style.pointerEvents = "none";
      el.setAttribute("aria-hidden", "true");
      el.setAttribute("tabindex", "-1");
      if (reducedMotion || el.classList.contains("tl-cluster")) marker.remove();
      else {
        const animation = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ATLAS_FADE_MS, fill: "forwards" });
        animation.onfinish = () => marker.remove();
      }
    }
    return () => { popup.remove(); };
    // Stable marker identities survive ordinary clock updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityMembership, zoomedIn, reducedMotion]);

  // Selection styling: selected + directly related entities stay bright; a label
  // chip names the selection since most marks are unlabeled by default.
  useEffect(() => {
    hoverPopupRef.current?.remove();
    assertionPopupRef.current?.remove();
    const related = new Set(relationships.map((r) => r.other.id));
    for (const { entityId, el } of markers.current) {
      if (entityId.startsWith("cluster:")) {
        const ids = entityId.slice(8).split(",");
        el.classList.toggle("is-dimmed", !!selectedId && !ids.includes(selectedId) && !ids.some((i) => related.has(i)));
        continue;
      }
      el.classList.toggle("is-selected", entityId === selectedId);
      el.classList.toggle("is-related", related.has(entityId));
      el.classList.toggle("is-dimmed", !!selectedId && entityId !== selectedId && !related.has(entityId));
    }
    labelRef.current?.remove();
    labelRef.current = null;
    const map = mapRef.current;
    // Only label the selection when it's actually on the map (e.g. inside the time window).
    const sel = selectedId ? entities.find((e) => e.id === selectedId) : null;
    const anchor = sel ? entityAnchor(sel) : null;
    if (map && sel && anchor) {
      const el = document.createElement("div");
      el.className = "tl-label";
      el.textContent = sel.canonical_name;
      labelRef.current = new mapboxgl.Marker({ element: el, offset: [0, 20], anchor: "top" })
        .setLngLat(anchor)
        .addTo(map);
    }
    return () => {
      labelRef.current?.remove();
      labelRef.current = null;
    };
  }, [selectedId, entities, relationships, allEntities, zoomedIn]);

  // Relationship lines for the selected entity only.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const sel = allEntities.find((e) => e.id === selectedId);
    const a = sel ? entityAnchor(sel) : null;
    const features: Feature[] = [];
    if (a)
      for (const { item: r, opacity: fade } of relationshipPresence) {
        const o = allEntities.find((e) => e.id === r.other.id);
        const b = o ? entityAnchor(o) : null;
        if (!b) continue;
        const same = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 0.01;
        // Co-located anchors (e.g. umbrella → member at one region): draw a small loop-free tick instead of nothing.
        const coords = same ? curve(a, [b[0] + 1.2, b[1] + 0.8], 0.3) : curve(a, b, 0.12);
        features.push({ type: "Feature", properties: { id: r.id, fade }, geometry: { type: "LineString", coordinates: coords } });
      }
    (map.getSource("rels") as mapboxgl.GeoJSONSource).setData({ type: "FeatureCollection", features } as Feature);
  }, [ready, relationshipPresence, selectedId, allEntities]);

  // Contact corridors within the timeline window. Undirected: no arrowheads.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const BAND_BASE: Record<string, number> = { green: 0.3, yellow: 0.18, red: 0.1, none: 0.14 };
    const features: Feature[] = [];
    for (const { item: c, opacity: fade } of contactPresence) {
      const ea = allEntities.find((e) => e.id === c.a.id);
      const eb = allEntities.find((e) => e.id === c.b.id);
      const a = ea ? entityAnchor(ea) : null;
      const b = eb ? entityAnchor(eb) : null;
      if (!a || !b) continue;
      const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // Close endpoints read as a shared contact zone; far ones as a narrower corridor.
      const bandWidth = Math.min(22, Math.max(10, 26 - dist * 0.35));
      const conf = c.provenance_confidence === "low" ? 0.55 : c.provenance_confidence === "medium" ? 0.8 : 1;
      let opacity = (BAND_BASE[c.evidence_quality ?? "none"] ?? 0.14) * conf;
      if (selectedId) {
        const involved = c.a.id === selectedId || c.b.id === selectedId;
        opacity = involved ? Math.min(0.45, opacity * 1.5) : opacity * 0.25;
      }
      features.push({
        type: "Feature",
        properties: {
          id: c.id,
          family: c.family,
          bandWidth,
          bandOpacity: opacity * fade,
          coreOpacity: Math.min(0.6, opacity * 2.2) * fade,
        },
        geometry: { type: "LineString", coordinates: curve(a, b, 0.1) },
      });
    }
    (map.getSource("contacts") as mapboxgl.GeoJSONSource).setData({ type: "FeatureCollection", features } as Feature);
  }, [ready, contactPresence, selectedId, allEntities]);

  // Density backdrop: at most one snapshot loaded at a time, swapped when the
  // timeline moves to a different snapshot year. Never filtered by selection.
  const densityCache = useRef<Record<string, Feature>>({});
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const src = map.getSource("density") as mapboxgl.GeoJSONSource | undefined;
    if (!src) return;
    if (!densityUrl || !layers.density) {
      src.setData(EMPTY as Feature);
      return;
    }
    const cached = densityCache.current[densityUrl];
    if (cached) {
      src.setData(cached);
      return;
    }
    let cancelled = false;
    fetch(densityUrl, { cache: "no-cache" })
      .then((r) => r.json())
      .then((fc: Feature) => {
        if (cancelled) return;
        densityCache.current[densityUrl] = fc;
        src.setData(fc);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ready, densityUrl, layers.density]);

  // Layer toggles: entities (markers), contacts, movements, relationships, density.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const set = (id: string, on: boolean) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    };
    set("density", layers.density);
    for (const id of ["contact-band", "contact-casing", "contact-core", "contact-hit"]) set(id, layers.contacts);
    for (const id of ["move-corridor", "move-dashed", "move-dotted", "move-head", "move-hit"]) set(id, layers.movements);
    for (const id of ["rel-line", "rel-hit"]) set(id, layers.relationships);
    for (const { el } of markers.current) el.style.display = layers.entities ? "" : "none";
    if (labelRef.current) labelRef.current.getElement().style.display = layers.entities ? "" : "none";
  }, [ready, layers, entities, zoomedIn, selectedId]);

  // Movements within the timeline window.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const lines: Feature[] = [];
    const headPaths: { pts: LngLat[]; size: number; color: string; opacity: number }[] = [];
    for (const { item: m, opacity: fade } of movementPresence) {
      if (!m.origin || !m.destination || m.origin.lat === null || m.origin.lon === null || m.destination.lat === null || m.destination.lon === null)
        continue;
      const a: LngLat = [m.origin.lon, m.origin.lat];
      const b: LngLat = [m.destination.lon, m.destination.lat];
      const pts = curve(a, b, 0.15);
      const p = STYLE_PAINT[m.style] ?? STYLE_PAINT["dashed_arrow"] ?? { width: 3, blur: 0, alpha: 0.75 };
      const ev = m.evidence_quality ?? "none";
      const dim = !!selectedId && m.entity_id !== selectedId ? 0.3 : 1;
      const opacity = p.alpha * (EVIDENCE_ALPHA[ev] ?? 0.5) * dim * fade;
      const color = themeColor(EVIDENCE_COLOR_TOKEN[ev] ?? "--map-movement-none");
      lines.push({
        type: "Feature",
        properties: { id: m.id, style: m.style, color, width: p.width, blur: p.blur, opacity },
        geometry: { type: "LineString", coordinates: pts },
      });
      headPaths.push({ pts, size: Math.max(12, p.width * 1.6), color, opacity: Math.min(0.85, opacity * 1.6) });
    }
    (map.getSource("moves") as mapboxgl.GeoJSONSource).setData({ type: "FeatureCollection", features: lines } as Feature);
    const syncHeads = () => {
      const heads = headPaths.map(({ pts, size, color, opacity }) => ({
        type: "Feature",
        properties: { color, opacity },
        geometry: { type: "Polygon", coordinates: [arrowHead(map, pts, size)] },
      }));
      (map.getSource("heads") as mapboxgl.GeoJSONSource).setData({ type: "FeatureCollection", features: heads } as Feature);
    };
    syncHeads();
    map.on("zoom", syncHeads);
    map.on("resize", syncHeads);
    return () => {
      map.off("zoom", syncHeads);
      map.off("resize", syncHeads);
    };
  }, [ready, movementPresence, selectedId]);

  // Pan into the unobscured map area without changing the user's zoom — only
  // when the selection itself changes, so timeline/filter updates never drag
  // the user back to their marker while exploring elsewhere.
  const pannedSelectionRef = useRef<string | null>(atlasSnapshot.camera ? selectedId : null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !selectedId) {
      return;
    }
    const previous = pannedSelectionRef.current;
    pannedSelectionRef.current = selectedId;
    if (!shouldFocusSelection(previous, selectedId, autoFocus)) return;
    const e = entities.find((x) => x.id === selectedId);
    const clicked = clickedAnchorRef.current?.id === selectedId ? clickedAnchorRef.current : null;
    const anchor = clicked?.anchor ?? (e ? entityAnchor(e) : null);
    if (!anchor) return;
    // Wait for the selected drawer and compact controls to settle before measuring.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const mobile = window.innerWidth < 768;
        const timelineTop = document.querySelector('[data-testid="timeline-panel"]')?.getBoundingClientRect().top;
        const controlsBottom = document.querySelector('[data-testid="atlas-controls"]')?.getBoundingClientRect().bottom;
        const measuredBottom = mobile && timelineTop != null ? window.innerHeight - timelineTop : bottomInset;
        const measuredTop = mobile && controlsBottom != null ? controlsBottom + 16 : topInset;
        map.easeTo({
      center: anchor,
      zoom: map.getZoom(),
      padding: { top: 0, left: 0, right: 0, bottom: 0 },
      retainPadding: false,
      offset: [(leftInset - rightInset) / 2 - (clicked?.offset[0] ?? 0), (measuredTop - measuredBottom - 24) / 2 - (clicked?.offset[1] ?? 0)],
      duration: reducedMotion ? 0 : CAMERA_DURATION_MS,
        });
      });
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- insets/entities intentionally excluded: only re-pan on a new selection
  }, [ready, selectedId]);

  const lastReset = useRef(resetView);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || lastReset.current === resetView) return;
    lastReset.current = resetView;
    hoverPopupRef.current?.remove();
    assertionPopupRef.current?.remove();
    map.stop();
    map.fitBounds(ATLAS_BOUNDS, { padding: { top: topInset, left: leftInset, right: rightInset, bottom: bottomInset }, retainPadding: false, duration: reducedMotion ? 0 : CAMERA_DURATION_MS });
    // Reset is an explicit command; timeline and selection never trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, resetView]);

  return (
    <div className="absolute inset-0">
      <div ref={container} className="h-full w-full" />
    </div>
  );
}
