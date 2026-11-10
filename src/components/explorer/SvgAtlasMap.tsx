import { useEffect, useMemo, useRef, useState } from "react";
import { geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { select } from "d3-selection";
import "d3-transition";
import { ATLAS_BOUNDS, CAMERA_DURATION_MS, defaultAtlasTransform, shouldFocusSelection } from "@/lib/atlas-camera";
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from "d3-zoom";
import { Minus, Plus } from "lucide-react";
import land from "@/data/atlas-land.json";
import { Button } from "@/components/ui/button";
import { entityAnchor, formatBce, EVIDENCE_LABEL, type Entity, type Movement, type ContactView, type RelationshipView, type LayerVisibility } from "@/lib/entities";
import { groupAtlasAnchors, schematicCurve, selectionTransform } from "@/lib/svg-atlas";
import { useAtlasPresence } from "@/hooks/use-atlas-presence";
import { scaledDensityRadius } from "@/lib/density-scale";

interface Props {
  reducedMotion: boolean; autoFocus: boolean; resetView: number;
  entities: Entity[]; allEntities: Entity[]; selectedId: string | null;
  onSelect: (id: string) => void; movements: Movement[]; contacts: ContactView[];
  relationships: RelationshipView[]; layers: LayerVisibility; densityUrl: string | null;
  leftInset: number; rightInset: number; topInset: number; bottomInset: number;
}
type Density = { geometry: { coordinates: [number, number] }; properties: { visual_weight: number; population_density: number; year_bce: number } };

export default function SvgAtlasMap(props: Props) {
  const { entities, allEntities, selectedId, onSelect, movements, contacts, relationships, layers, densityUrl } = props;
  const entityPresence = useAtlasPresence(entities, props.reducedMotion);
  const movementPresence = useAtlasPresence(movements, props.reducedMotion);
  const contactPresence = useAtlasPresence(contacts, props.reducedMotion);
  const relationshipPresence = useAtlasPresence(relationships, props.reducedMotion);
  const presenceById = new Map(entityPresence.map(record => [record.item.id, record]));
  const container = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const behavior = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [size, setSize] = useState({ width: 1280, height: 800 });
  const [transform, setTransform] = useState(zoomIdentity);
  const transformRef = useRef<ZoomTransform>(zoomIdentity);
  const [density, setDensity] = useState<Density[]>([]);
  const [densityFailed, setDensityFailed] = useState(false);
  const latest = useRef(props);
  latest.current = props;
  const projection = useMemo(() => geoMercator().center([54, 35]).scale(size.width / 2.8).translate([size.width / 2, size.height / 2]), [size]);
  const projectRef = useRef(projection);
  projectRef.current = projection;
  const landPath = useMemo(() => geoPath(projection)(land as GeoPermissibleObjects) ?? "", [projection]);
  const groups = useMemo(() => groupAtlasAnchors(entityPresence.map(record => record.item)), [entityPresence]);
  const related = new Set(relationships.map((r) => r.other.id));
  const point = (coordinate: [number, number]): [number, number] => {
    const p = projection(coordinate) ?? [0, 0];
    return [p[0] * transform.k + transform.x, p[1] * transform.k + transform.y];
  };
  const entityPoint = (id: string) => {
    const e = allEntities.find((item) => item.id === id);
    const anchor = e ? entityAnchor(e) : null;
    return anchor ? point(anchor) : null;
  };

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ width: el.clientWidth, height: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const navigation = zoom<SVGSVGElement, unknown>().scaleExtent([0.6, 16])
      .filter((event) => !event.target.closest("foreignObject") && (!event.button || event.type === "wheel"))
      .on("zoom", (event) => { transformRef.current = event.transform; setTransform(event.transform); });
    behavior.current = navigation;
    select(el).call(navigation);
    return () => { select(el).interrupt().on(".zoom", null); };
  }, []);

  // Only a new selection pans; time-window restoration must not move the user's view.
  const lastSelection = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedId) return;
    const previous = lastSelection.current;
    lastSelection.current = selectedId;
    if (!shouldFocusSelection(previous, selectedId, props.autoFocus)) return;
    const frame = requestAnimationFrame(() => {
      const current = latest.current;
      const entity = current.entities.find((e) => e.id === selectedId);
      const anchor = entity ? entityAnchor(entity) : null;
      const p = anchor ? projectRef.current(anchor) : null;
      const el = svg.current, nav = behavior.current;
      if (!p || !el || !nav) return;
      const next = selectionTransform(transformRef.current, p as [number, number],
        { width: el.clientWidth, height: el.clientHeight },
        { left: current.leftInset, right: current.rightInset, top: current.topInset, bottom: current.bottomInset });
      const target = zoomIdentity.translate(next.x, next.y).scale(next.k);
      select(el).interrupt();
      if (current.reducedMotion) select(el).call(nav.transform, target);
      else select(el).transition().duration(CAMERA_DURATION_MS).call(nav.transform, target);
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedId]);

  useEffect(() => {
    setDensity([]); setDensityFailed(false);
    if (!layers.density || !densityUrl) return;
    const abort = new AbortController();
    // The same bundled snapshot is used in isolated browsers without a third-party host.
    const filename = densityUrl.split("/").pop();
    if (!filename || !/^population_density_\d+bce\.geojson$/.test(filename)) { setDensityFailed(true); return; }
    fetch(`/density/${filename}`, { signal: abort.signal, cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error("Density unavailable");
      return r.json();
    }).then((data) => setDensity(data.features)).catch(() => { if (!abort.signal.aborted) setDensityFailed(true); });
    return () => abort.abort();
  }, [densityUrl, layers.density]);

  const lastReset = useRef(props.resetView);
  useEffect(() => {
    if (lastReset.current === props.resetView) return;
    lastReset.current = props.resetView;
    const el = svg.current, nav = behavior.current;
    const a = projection(ATLAS_BOUNDS[0]), b = projection(ATLAS_BOUNDS[1]);
    if (!el || !nav || !a || !b) return;
    const next = defaultAtlasTransform(a as [number, number], b as [number, number], size, { left: props.leftInset, right: props.rightInset, top: props.topInset, bottom: props.bottomInset });
    const target = zoomIdentity.translate(next.x, next.y).scale(next.k);
    select(el).interrupt();
    if (props.reducedMotion) select(el).call(nav.transform, target);
    else select(el).transition().duration(CAMERA_DURATION_MS).call(nav.transform, target);
    // Only explicit reset commands move the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.resetView]);

  const changeZoom = (factor: number) => {
    if (svg.current && behavior.current) select(svg.current).call(behavior.current.scaleBy, factor, [size.width / 2, size.height / 2]);
  };

  return <div ref={container} className="svg-atlas absolute inset-0">
    <svg ref={svg} width="100%" height="100%" aria-label="Interactive atlas map without WebGL" className="touch-none" data-zoom={transform.k.toFixed(3)}>
      <g transform={transform.toString()}><path d={landPath} className="svg-atlas-land" vectorEffect="non-scaling-stroke" /></g>
      {layers.density && <g aria-label="Estimated population density">{density.filter((c) => c.properties.population_density >= 0.1).map((cell, i) => {
        const p = point(cell.geometry.coordinates);
        return <circle key={i} cx={p[0]} cy={p[1]} r={scaledDensityRadius(Math.min(18, (cell.properties.visual_weight + 1.8) * transform.k))} className="svg-atlas-density"><title>{cell.properties.population_density} people/km² · {cell.properties.year_bce} BCE · HYDE 3.2.1 model</title></circle>;
      })}</g>}
      {layers.contacts && <g aria-label="Contact corridors">{contactPresence.map(({ item: c, opacity: fade }) => {
        const a = entityPoint(c.a.id), b = entityPoint(c.b.id);
        if (!a || !b) return null;
        const opacity = (c.evidence_quality === "green" ? 0.3 : 0.18) * (c.provenance_confidence === "low" ? 0.55 : c.provenance_confidence === "medium" ? 0.8 : 1) * (selectedId && c.a.id !== selectedId && c.b.id !== selectedId ? 0.25 : 1);
        return <path key={c.id} d={schematicCurve(a, b, 0.1)} className="svg-atlas-contact" strokeOpacity={opacity * fade}><title>{c.a.canonical_name} ↔ {c.b.canonical_name} · {c.label} · {formatBce(c.start_year_bce, c.end_year_bce)} · Contact does not imply migration</title></path>;
      })}</g>}
      {layers.movements && <g aria-label="Movement corridors">{movementPresence.map(({ item: m, opacity: fade }) => {
        if (m.origin?.lon == null || m.origin.lat == null || m.destination?.lon == null || m.destination.lat == null) return null;
        const a = point([m.origin.lon, m.origin.lat]), b = point([m.destination.lon, m.destination.lat]);
        const head = Math.min(12, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.2);
        const width = m.style === "soft_arrow" ? 12 : m.style === "solid_arrow" ? 6 : 3;
        return <g key={m.id} className="svg-atlas-movement" data-evidence={m.evidence_quality ?? "none"} opacity={(selectedId && selectedId !== m.entity_id ? 0.25 : 0.8) * fade}>
          <defs><marker id={`svg-arrow-${m.id}`} markerUnits="userSpaceOnUse" markerWidth={head} markerHeight={head} refX={head} refY={head / 2} orient="auto"><path d={`M0,0 L${head},${head / 2} L0,${head} Z`} fill="currentColor" /></marker></defs>
          <path d={schematicCurve(a, b)} strokeWidth={width} strokeDasharray={m.style === "dashed_arrow" ? "8 5" : m.style === "dotted_arrow" ? "2 5" : undefined} markerEnd={`url(#svg-arrow-${m.id})`}><title>{allEntities.find((e) => e.id === m.entity_id)?.canonical_name} · {m.type_label} · {formatBce(m.start_year_bce, m.end_year_bce)} · {EVIDENCE_LABEL[m.evidence_quality ?? "yellow"]}{m.qualification ? ` · ${m.qualification}` : ""}</title></path>
        </g>;
      })}</g>}
      {layers.relationships && selectedId && <g aria-label="Selected entity relationships">{relationshipPresence.map(({ item: r, opacity: fade }) => {
        const a = entityPoint(selectedId), b = entityPoint(r.other.id);
        if (!a || !b) return null;
        return <path key={r.id} d={schematicCurve(a, b)} className="svg-atlas-relationship" opacity={fade}><title>{r.label} · {r.other.canonical_name} · {formatBce(r.start_year_bce, r.end_year_bce)}</title></path>;
      })}</g>}
      {layers.entities && groups.flatMap((group) => {
        const p = point(group.anchor);
        const activeEntities = group.entities.filter(e => presenceById.get(e.id)?.active);
        if (activeEntities.length > 1 && transform.k < 2 && !group.entities.some((e) => e.id === selectedId)) {
          return [<foreignObject key={`cluster:${group.anchor.join()}`} x={p[0] - 18} y={p[1] - 18} width={36} height={36} overflow="visible">
            <Button variant="ghost" className="tl-cluster h-8 w-8 p-0" aria-label={`Zoom to ${activeEntities.length} entities at ${activeEntities[0]?.places[0]?.place_name ?? "this anchor"}`} onClick={() => {
              const el = svg.current, nav = behavior.current;
              if (!el || !nav) return;
              const base = projection(group.anchor);
              if (!base) return;
              const k = 2.3;
              select(el).call(nav.transform, zoomIdentity.translate(size.width / 2 - base[0] * k, size.height / 2 - base[1] * k).scale(k));
            }}>{activeEntities.length}</Button>
          </foreignObject>];
        }
        return group.entities.map((e, index) => {
          const radius = group.entities.length > 1 ? Math.min(16 + group.entities.length * 5, 60) : 0;
          const angle = index * Math.PI * 2 / group.entities.length;
          const x = p[0] + Math.cos(angle) * radius, y = p[1] + Math.sin(angle) * radius;
          const selected = e.id === selectedId;
          const presence = presenceById.get(e.id);
          return <foreignObject key={e.id} x={x - 16} y={y - 16} width={32} height={32} overflow="visible" opacity={presence?.opacity ?? 1} pointerEvents={presence?.active ? "auto" : "none"} aria-hidden={!presence?.active}>
            <Button variant="ghost" title={`${e.canonical_name} · ${formatBce(e.start_year_bce, e.end_year_bce)}`} aria-label={`Select ${e.canonical_name}`} aria-pressed={selected} disabled={!presence?.active}
              data-type={e.entity_type} data-evidence={e.entity_evidence_quality} data-scope={e.scope_status}
              className={`tl-mark !h-8 !w-8 hover:bg-transparent ${selected ? "is-selected" : selectedId && !related.has(e.id) ? "is-dimmed" : ""}`} onClick={() => onSelect(e.id)}>
              <span className="tl-mark-shape" />
            </Button>
            {selected && <span className="tl-label svg-atlas-label">{e.canonical_name}</span>}
          </foreignObject>;
        }).sort((a, b) => Number(a.key === selectedId) - Number(b.key === selectedId));
      })}
    </svg>
    <div className="absolute top-2.5 flex flex-col rounded-md border border-border bg-glass" style={{ right: props.rightInset ? props.rightInset - 10 : 10 }}>
      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none" title="Zoom in" aria-label="Zoom in" onClick={() => changeZoom(1.4)}><Plus className="h-4 w-4" /></Button>
      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none border-t border-border" title="Zoom out" aria-label="Zoom out" onClick={() => changeZoom(1 / 1.4)}><Minus className="h-4 w-4" /></Button>
    </div>
    <p className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap bg-glass px-2 text-[9px] text-muted-foreground">Natural Earth · {densityFailed ? "Density unavailable" : "SVG map"}</p>
  </div>;
}