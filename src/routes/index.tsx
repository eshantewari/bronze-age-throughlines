import { createFileRoute, Link, useNavigate, useRouter, ClientOnly, type ErrorComponentProps } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Info, X, List, Map, RotateCcw } from "lucide-react";
import {
  DEFAULT_LAYERS,
  EMPTY_FILTERS,
  ENTITY_TYPES,
  TIMELINE_MAX_BCE,
  TIMELINE_MIN_BCE,
  contactsQuery,
  densitySnapshotsQuery,
  entitiesQuery,
  filterEntities,
  movementsQuery,
  nearestDensitySnapshot,
  overlapsWindow,
  relationshipsQuery,
  type EntityType,
  type Filters,
  type LayerVisibility,
} from "@/lib/entities";
import { EntityDetail } from "@/components/explorer/EntityDetail";
import { ControlPanel, Legend } from "@/components/explorer/AtlasControls";
import { CameraControls } from "@/components/explorer/CameraControls";
import { useAtlasCamera } from "@/hooks/use-atlas-camera";
import { useAtlasShortcuts } from "@/hooks/use-atlas-shortcuts";
import { HistoryTimeline } from "@/components/explorer/HistoryTimeline";
import { useHistoryPlayback } from "@/hooks/use-history-playback";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { activeAtlasSelection } from "@/lib/atlas-selection";
import { AtlasFallback } from "@/components/explorer/AtlasFallback";
import { atlasSnapshot } from "@/lib/atlas-snapshot";

const AtlasMap = lazy(() => import("@/components/explorer/AtlasMap"));
const SvgAtlasMap = lazy(() => import("@/components/explorer/SvgAtlasMap"));

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { entity?: string | undefined } => ({
    entity: typeof s["entity"] === "string" ? s["entity"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "THROUGHlines — A Bronze Age atlas" },
      {
        name: "description",
        content:
          "Explore Bronze Age societies, populations, archaeological cultures, languages and umbrella terms across a map and timeline.",
      },
      { property: "og:title", content: "THROUGHlines — A Bronze Age atlas" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content: "An evidence-aware map of the Bronze Age that keeps peoples, cultures and languages distinct.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(entitiesQuery()),
  component: Atlas,
  errorComponent: LoadError,
  notFoundComponent: () => <p className="p-10">Nothing here.</p>,
});

function LoadError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="p-10">
      <p>The atlas could not load. {error instanceof Error ? error.message : ""}</p>
      <Button className="mt-4" onClick={() => { router.invalidate(); reset(); }}>Try again</Button>
    </div>
  );
}

function MapFallback() {
  return <div className="absolute inset-0 bg-secondary" />;
}

function Atlas() {
  const [mapUnavailable, setMapUnavailable] = useState(false);
  const [fallbackList, setFallbackList] = useState(false);
  const { data: entities } = useSuspenseQuery(entitiesQuery());
  // Restore in-memory atlas state after SPA navigation (e.g. returning from Living History).
  const [filters, setFilters] = useState<Filters>(() => atlasSnapshot.filters ?? {
    ...EMPTY_FILTERS,
    fromBce: TIMELINE_MIN_BCE,
    toBce: TIMELINE_MAX_BCE,
  });
  const { entity: rememberedId } = Route.useSearch();
  const playback = useHistoryPlayback(atlasSnapshot.playback);
  const camera = useAtlasCamera();
  const effectiveFilters = useMemo(() => playback.mode === "history"
    ? { ...filters, fromBce: playback.year, toBce: playback.year } : filters,
    [filters, playback.mode, playback.year]);
  // The URL remembers selection intent even while its entity is outside the timeline.
  const inWindow = useMemo(
    () =>
      new Set(
        filterEntities(entities, { ...EMPTY_FILTERS, fromBce: effectiveFilters.fromBce, toBce: effectiveFilters.toBce }).map((e) => e.id),
      ),
    [entities, effectiveFilters.fromBce, effectiveFilters.toBce],
  );
  const selectedId = activeAtlasSelection(rememberedId, inWindow);
  const navigate = useNavigate({ from: "/" });
  const isMobile = useIsMobile();
  const controlsRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const [timelineInset, setTimelineInset] = useState(160);
  const [panelInsets, setPanelInsets] = useState({ top: 180, bottom: 0 });
  useEffect(() => {
    const measure = () => {
      setPanelInsets({
        top: (controlsRef.current?.getBoundingClientRect().bottom ?? 156) + 16,
        bottom: drawerRef.current?.getBoundingClientRect().height ?? 0,
      });
      setTimelineInset((timelineRef.current?.getBoundingClientRect().height ?? 128) + 32);
    };
    const observer = new ResizeObserver(measure);
    if (controlsRef.current) observer.observe(controlsRef.current);
    if (drawerRef.current) observer.observe(drawerRef.current);
    if (timelineRef.current) observer.observe(timelineRef.current);
    measure();
    return () => observer.disconnect();
  }, [selectedId, isMobile]);
  const visible = useMemo(() => filterEntities(entities, effectiveFilters), [entities, effectiveFilters]);
  // Per-kind counts reflect every filter except the kind filter itself, so the
  // numbers stay useful while toggling kinds.
  const typeCounts = useMemo(() => {
    const base = filterEntities(entities, { ...effectiveFilters, types: [] });
    const counts = Object.fromEntries(ENTITY_TYPES.map((t) => [t, 0])) as Record<EntityType, number>;
    for (const e of base) counts[e.entity_type] += 1;
    return counts;
  }, [entities, effectiveFilters]);
  const selected = entities.find((e) => e.id === selectedId) ?? null;
  const { data: movementData } = useQuery(movementsQuery());
  const { data: contactData } = useQuery(contactsQuery());
  const { data: relData } = useQuery({ ...relationshipsQuery(rememberedId ?? ""), enabled: !!rememberedId });
  // Relationship lines only when both ends exist in the current time window.
  const relationships = useMemo(
    () =>
      selectedId && inWindow.has(selectedId) ? (relData ?? []).filter((r) => inWindow.has(r.other.id) && overlapsWindow(r.start_year_bce, r.end_year_bce, effectiveFilters.fromBce, effectiveFilters.toBce)) : [],
    [selectedId, relData, inWindow, effectiveFilters.fromBce, effectiveFilters.toBce],
  );
  const [layers, setLayers] = useState<LayerVisibility>(() => atlasSnapshot.layers ?? DEFAULT_LAYERS);
  useEffect(() => {
    atlasSnapshot.filters = filters;
    atlasSnapshot.layers = layers;
    atlasSnapshot.playback = { mode: playback.mode, year: playback.year, speed: playback.speed };
  }, [filters, layers, playback.mode, playback.year, playback.speed]);
  const { data: densitySnaps } = useQuery(densitySnapshotsQuery());
  // The density backdrop always shows the single nearest real snapshot year.
  const densitySnap = useMemo(
    () => nearestDensitySnapshot(densitySnaps ?? [], effectiveFilters.fromBce, effectiveFilters.toBce),
    [densitySnaps, effectiveFilters.fromBce, effectiveFilters.toBce],
  );
  const movements = useMemo(
    () => (movementData ?? []).filter((m) => overlapsWindow(m.start_year_bce, m.end_year_bce, effectiveFilters.fromBce, effectiveFilters.toBce)),
    [movementData, effectiveFilters.fromBce, effectiveFilters.toBce],
  );
  const contacts = useMemo(
    () => (contactData ?? []).filter((c) => overlapsWindow(c.start_year_bce, c.end_year_bce, effectiveFilters.fromBce, effectiveFilters.toBce)),
    [contactData, effectiveFilters.fromBce, effectiveFilters.toBce],
  );
  // Keep the selected entity and its directly related entities on the map even if search/kind
  // filters would hide them — but never outside the time window.
  const mapped = useMemo(() => {
    const extra = [selected, ...relationships.map((r) => entities.find((e) => e.id === r.other.id))].filter(
      (e): e is NonNullable<typeof e> => !!e && inWindow.has(e.id) && !visible.includes(e),
    );
    return extra.length ? [...visible, ...new Set(extra)] : visible;
  }, [visible, selected, relationships, entities, inWindow]);
  const select = (id?: string) => navigate({ search: { entity: id }, replace: true });
  useAtlasShortcuts(playback, () => {
    select(undefined);
    document.querySelectorAll(".mapboxgl-popup-close-button").forEach(el => { if (el instanceof HTMLElement) el.click(); });
  });

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-background">
      {mapUnavailable && !fallbackList ? <ClientOnly fallback={<MapFallback />}>
        <Suspense fallback={<MapFallback />}>
          <SvgAtlasMap entities={mapped} allEntities={entities} selectedId={selectedId ?? null} onSelect={select} reducedMotion={playback.reducedMotion} autoFocus={camera.autoFocus} resetView={camera.resetView}
            movements={movements} relationships={relationships} contacts={contacts} layers={layers}
            densityUrl={layers.density ? (densitySnap?.asset_url ?? null) : null}
            rightInset={selected && !isMobile ? 460 : 0} leftInset={isMobile ? 0 : 320}
            topInset={isMobile ? panelInsets.top : 40} bottomInset={selected && isMobile ? panelInsets.bottom + timelineInset : timelineInset} />
        </Suspense>
      </ClientOnly> : mapUnavailable ? (
        <div className={`absolute bottom-40 left-4 right-4 md:left-[340px] md:top-6 ${selected && !isMobile ? "md:right-[464px]" : "md:right-20"}`}
          style={isMobile ? { top: panelInsets.top, bottom: selected ? panelInsets.bottom + timelineInset : timelineInset } : undefined}>
          <AtlasFallback entities={visible} selectedId={selectedId} onSelect={select} onRetry={() => setMapUnavailable(false)} />
        </div>
      ) : <ClientOnly fallback={<MapFallback />}>
        <Suspense fallback={<MapFallback />}>
          <AtlasMap
            onUnavailable={() => setMapUnavailable(true)}
            reducedMotion={playback.reducedMotion} autoFocus={camera.autoFocus} resetView={camera.resetView}
            entities={mapped}
            selectedId={selectedId ?? null}
            onSelect={select}
            rightInset={selected && !isMobile ? 460 : 0}
            leftInset={isMobile ? 0 : 320}
            topInset={isMobile ? panelInsets.top : 40}
            bottomInset={selected && isMobile ? panelInsets.bottom + timelineInset : timelineInset}
            allEntities={entities}
            movements={movements}
            relationships={relationships}
            contacts={contacts}
            layers={layers}
            densityUrl={layers.density ? (densitySnap?.asset_url ?? null) : null}
          />
        </Suspense>
      </ClientOnly>}

      {mapUnavailable && <div className="atlas-panel absolute top-[124px] z-10 flex flex-col rounded-md border border-border bg-glass md:top-[82px]"
        style={{ right: selected && !isMobile ? 450 : 10 }}>
        <Button variant="ghost" size="icon" className="h-8 w-8" title={fallbackList ? "Show map" : "Show records"}
          aria-label={fallbackList ? "Show map" : "Show records"} onClick={() => setFallbackList((v) => !v)}>
          {fallbackList ? <Map className="h-4 w-4" /> : <List className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Retry interactive map" aria-label="Retry interactive map" onClick={() => setMapUnavailable(false)}><RotateCcw className="h-4 w-4" /></Button>
      </div>}

      {!(mapUnavailable && fallbackList) && <CameraControls autoFocus={camera.autoFocus} onToggleFocus={camera.toggleFocus} onReset={camera.reset} rightInset={selected && !isMobile ? 460 : 0} fallback={mapUnavailable} />}

      <h1 className="sr-only">THROUGHlines — Bronze Age atlas</h1>

      <div className="atlas-panel pointer-events-auto absolute right-16 top-4 z-10 hidden rounded-md border border-border bg-glass shadow-atlas-panel backdrop-blur-md md:block">
        <Link
          to="/about"
          className="block px-4 py-2 text-sm font-medium text-foreground transition-colors hover:text-primary"
        >
          About
        </Link>
      </div>

      {/* Mobile: a compact icon tucked under the zoom buttons, clear of the panels. */}
      <Link
        to="/about"
        aria-label="About THROUGHlines"
        className="atlas-panel pointer-events-auto absolute right-2.5 top-[82px] z-10 grid h-[34px] w-[34px] place-items-center rounded-md border border-border bg-glass shadow-atlas-panel backdrop-blur-md md:hidden"
      >
        <Info className="h-4 w-4" />
      </Link>

      <div ref={controlsRef} data-testid="atlas-controls" className="pointer-events-none absolute left-4 top-4 z-10">
        <ControlPanel
          selectedId={selectedId}
          filters={filters}
          onChange={setFilters}
          count={visible.length}
          total={entities.length}
          typeCounts={typeCounts}
          layers={layers}
          onLayersChange={setLayers}
          densityYear={densitySnap?.year_bce ?? null}
        />
      </div>

      <div
        ref={timelineRef}
        className={`pointer-events-none absolute inset-x-4 z-30 flex-col items-start gap-2 transition-[right] duration-300 lg:flex-row lg:items-end flex`}
        data-testid="timeline-panel"
        style={{ right: selected && !isMobile ? 456 : 16, bottom: selected && isMobile ? panelInsets.bottom + 8 : 16 }}
      >
        <div className="order-2 min-w-0 w-full flex-1 lg:order-1">
          <HistoryTimeline playback={playback}
            from={filters.fromBce ?? TIMELINE_MIN_BCE}
            to={filters.toBce ?? TIMELINE_MAX_BCE}
            onChange={(fromBce, toBce) => setFilters((f) => ({ ...f, fromBce, toBce }))}
          />
        </div>
        {!isMobile && <div className="order-1 hidden lg:order-2 lg:block">
          <Legend />
        </div>}
      </div>

      {selectedId && (
        <aside
          ref={drawerRef}
          aria-label="Entity details"
          className="absolute z-20 overflow-y-auto border-border bg-background/95 shadow-atlas-drawer backdrop-blur-md max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[50dvh] max-md:rounded-t-lg max-md:border-t md:bottom-0 md:right-0 md:top-0 md:w-[440px] md:border-l animate-in fade-in slide-in-from-right-4 duration-300"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background/90 px-6 py-3 backdrop-blur">
            {selected ? (
              <Link
                to="/entity/$id"
                params={{ id: selected.id }}
                className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Shareable page ↗
              </Link>
            ) : (
              <span />
            )}
            <Button
              variant="ghost"
              size="icon"
              type="button"
              aria-label="Close details"
              onClick={() => select(undefined)}
              className="h-6 w-6 rounded-sm p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="px-6 py-6">
            {selected ? (
              <EntityDetail entity={selected} window={{ fromBce: effectiveFilters.fromBce, toBce: effectiveFilters.toBce }} />
            ) : (
              <p className="text-sm text-muted-foreground">No entity found with ID {selectedId}.</p>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
