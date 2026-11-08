import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { ENTITY_TYPE_LABEL, EVIDENCE_LABEL, formatBce, type Entity } from "@/lib/entities";

interface Props {
  entities: Entity[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Right-hand padding (px) to keep the selection clear of the drawer. */
  rightInset: number;
  bottomInset: number;
}

const INITIAL_BOUNDS: [[number, number], [number, number]] = [
  [0, 22],
  [108, 52],
];
const FAN_RADIUS = 16;

function escape(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

function tune(map: mapboxgl.Map) {
  const style = map.getStyle();
  for (const layer of style.layers ?? []) {
    const id = layer.id;
    try {
      if (layer.type === "background") map.setPaintProperty(id, "background-color", "#efe9de");
      if (layer.type === "fill" && id.includes("water")) map.setPaintProperty(id, "fill-color", "#d6dcdc");
      if (layer.type === "fill" && (id.includes("land") || id.includes("national-park")))
        map.setPaintProperty(id, "fill-opacity", 0.35);
      if (layer.type === "line" && id.includes("admin") && id.includes("bg")) {
        map.setLayoutProperty(id, "visibility", "none");
      } else if (layer.type === "line" && id.includes("admin")) {
        map.setPaintProperty(id, "line-opacity", 0.3);
        map.setPaintProperty(id, "line-color", "#8a7f70");
      }
      if (layer.type === "line" && (id.includes("road") || id.includes("rail"))) map.setLayoutProperty(id, "visibility", "none");
      if (layer.type === "symbol") {
        if (id.includes("road") || id.includes("poi") || id.includes("transit") || id.includes("airport"))
          map.setLayoutProperty(id, "visibility", "none");
        else {
          map.setPaintProperty(id, "text-opacity", id.includes("water") ? 0.55 : 0.4);
          map.setPaintProperty(id, "text-color", id.includes("water") ? "#6f7f84" : "#6b6255");
          map.setPaintProperty(id, "text-halo-color", "#efe9de");
        }
      }
    } catch {
      /* layer lacks property */
    }
  }
}

export default function AtlasMap({ entities, selectedId, onSelect, rightInset, bottomInset }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<{ entityId: string; marker: mapboxgl.Marker; el: HTMLElement }[]>([]);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const token = import.meta.env["VITE_LOVABLE_CONNECTOR_MAPBOX_PUBLIC_TOKEN"] as string | undefined;
    if (!container.current || !token) return;
    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: container.current,
      style: "mapbox://styles/mapbox/light-v11",
      bounds: INITIAL_BOUNDS,
      fitBoundsOptions: { padding: { top: 40, left: 340, right: 40, bottom: 160 } },
      projection: "mercator",
      attributionControl: true,
      dragRotate: false,
      pitchWithRotate: false,
      minZoom: 1.5,
      maxZoom: 7,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
    map.on("style.load", () => tune(map));
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Build marks for currently visible entities.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markers.current.forEach((m) => m.marker.remove());
    markers.current = [];

    const byPlace = new Map<string, { entity: Entity; lat: number; lon: number }[]>();
    for (const e of entities)
      for (const p of e.places) {
        if (p.lat === null || p.lon === null) continue;
        byPlace.set(p.place_id, [...(byPlace.get(p.place_id) ?? []), { entity: e, lat: p.lat, lon: p.lon }]);
      }

    const popup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 14, className: "tl-popup" });

    for (const group of byPlace.values()) {
      group.forEach(({ entity, lat, lon }, i) => {
        const n = group.length;
        const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
        const offset: [number, number] = n > 1 ? [Math.cos(angle) * FAN_RADIUS, Math.sin(angle) * FAN_RADIUS] : [0, 0];
        const el = document.createElement("button");
        el.type = "button";
        el.className = "tl-mark";
        el.dataset["type"] = entity.entity_type;
        el.dataset["evidence"] = entity.entity_evidence_quality ?? "none";
        el.dataset["entity"] = entity.id;
        el.setAttribute("aria-label", `${entity.canonical_name}, ${ENTITY_TYPE_LABEL[entity.entity_type]}`);
        el.innerHTML = '<span class="tl-mark-shape"></span>';
        const html = `<div class="tl-pop-type">${ENTITY_TYPE_LABEL[entity.entity_type]}</div>
          <div class="tl-pop-name">${escape(entity.canonical_name)}</div>
          <div class="tl-pop-meta">${formatBce(entity.start_year_bce, entity.end_year_bce)}${
            entity.entity_evidence_quality ? ` · ${EVIDENCE_LABEL[entity.entity_evidence_quality]}` : ""
          }</div>`;
        el.addEventListener("mouseenter", () => {
          popup.setLngLat([lon, lat]).setOffset([offset[0], offset[1] - 12]).setHTML(html).addTo(map);
          document.querySelectorAll(`.tl-mark[data-entity="${entity.id}"]`).forEach((m) => m.classList.add("is-hover"));
        });
        el.addEventListener("mouseleave", () => {
          popup.remove();
          document.querySelectorAll(".tl-mark.is-hover").forEach((m) => m.classList.remove("is-hover"));
        });
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          onSelectRef.current(entity.id);
        });
        const marker = new mapboxgl.Marker({ element: el, offset }).setLngLat([lon, lat]).addTo(map);
        markers.current.push({ entityId: entity.id, marker, el });
      });
    }
    return () => {
      popup.remove();
    };
  }, [entities]);

  // Selection styling.
  useEffect(() => {
    for (const { entityId, el } of markers.current) {
      el.classList.toggle("is-selected", entityId === selectedId);
      el.classList.toggle("is-dimmed", !!selectedId && entityId !== selectedId);
    }
  }, [selectedId, entities]);

  // Fit to selected entity's footprint.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const e = entities.find((x) => x.id === selectedId);
    const pts = e?.places.filter((p) => p.lat !== null && p.lon !== null) ?? [];
    if (!pts.length) return;
    const b = new mapboxgl.LngLatBounds();
    pts.forEach((p) => b.extend([p.lon!, p.lat!]));
    map.fitBounds(b, {
      padding: { top: 80, left: 80, right: rightInset + 80, bottom: bottomInset + 80 },
      maxZoom: 4.5,
      duration: 900,
    });
  }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="absolute inset-0">
      <div ref={container} className="h-full w-full" />
    </div>
  );
}
