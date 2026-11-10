import { useEffect, useState } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { ChevronDown, ChevronUp, Info, Search, X } from "lucide-react";
import {
  ENTITY_TYPES,
  ENTITY_TYPE_LABEL,
  EVIDENCE_LABEL,
  EVIDENCE_LEVELS,
  SCOPE_LABEL,
  SCOPE_STATUSES,
  TIMELINE_MAX_BCE,
  TIMELINE_MIN_BCE,
  type EntityType,
  type Filters,
  type LayerVisibility,
} from "@/lib/entities";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function TypeGlyph({ type }: { type: EntityType }) {
  return (
    <span className="tl-mark pointer-events-none !h-5 !w-5 shrink-0" data-type={type} aria-hidden>
      <span className="tl-mark-shape" />
    </span>
  );
}

function toggle<T>(arr: T[], v: T) {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

const LAYER_LABEL: Record<keyof LayerVisibility, string> = {
  entities: "Entities",
  contacts: "Contacts",
  movements: "Movements",
  relationships: "Relationships",
  density: "Population density",
};

export function ControlPanel({
  selectedId,
  filters,
  onChange,
  count,
  total,
  typeCounts,
  layers,
  onLayersChange,
  densityYear,
}: {
  selectedId?: string | undefined;
  filters: Filters;
  onChange: (f: Filters) => void;
  count: number;
  total: number;
  /** Visible entities per entity type, after the other filters. */
  typeCounts: Record<EntityType, number>;
  layers: LayerVisibility;
  onLayersChange: (l: LayerVisibility) => void;
  densityYear?: number | null;
}) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (window.innerWidth < 768) setOpen(false);
  }, []);
  useEffect(() => {
    if (selectedId && window.innerWidth < 768) setOpen(false);
  }, [selectedId]);
  return (
    <div className={cn("atlas-panel pointer-events-auto max-h-[calc(100dvh-150px)] w-[calc(100vw-2rem)] max-w-[300px] overflow-y-auto rounded-md border border-border bg-glass shadow-atlas-panel backdrop-blur-md", selectedId && "max-md:max-h-[calc(50dvh-120px)]")}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 pb-2 pt-3.5">
        <div className="min-w-0">
          <p className="font-serif text-xl leading-none tracking-tight">
            THROUGH<span className="italic">lines</span>
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Bronze Age atlas</p>
        </div>
        <Button variant="ghost" size="sm"
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="h-6 w-6 rounded-sm p-1 text-muted-foreground hover:text-foreground"
          aria-label={open ? "Collapse panel" : "Expand panel"}
          aria-expanded={open}
        >
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </div>

      <div className={cn("px-4 pb-3", !open && "hidden md:block")}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            id="search"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search names and aliases"
            className="h-9 w-full rounded-sm border border-input bg-background/70 pl-8 pr-7 text-sm outline-none placeholder:text-muted-foreground focus:border-ring"
          />
          {filters.search && (
            <Button variant="ghost" size="sm"
              type="button"
              aria-label="Clear search"
              onClick={() => onChange({ ...filters, search: "" })}
              className="absolute h-6 w-5 p-0 right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {layers.density && (
        <div aria-label="Population density scale" className="flex items-center gap-2 border-t border-border px-4 py-1.5 text-[11px] text-muted-foreground">
          <span>Sparse</span>
          <span className="tl-density-dot inline-block h-1 w-1 rounded-full opacity-30" />
          <span className="tl-density-dot inline-block h-1.5 w-1.5 rounded-full opacity-60" />
          <span className="tl-density-dot inline-block h-2 w-2 rounded-full" />
          <span>Dense</span>
          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="About population density" className="ml-auto h-7 w-7 text-muted-foreground">
                  <Info className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[260px] border border-border bg-atlas-info-surface text-atlas-info-ink shadow-atlas-panel">
                <p className="font-medium">HYDE 3.2.1{densityYear != null ? ` · ${densityYear} BCE snapshot` : ""}</p>
                <p className="mt-1 leading-relaxed">Estimated population density, not a census. Uses the nearest available snapshot (3000, 2000 or 1000 BCE), without interpolation. Independent of the cultures and languages shown on the map.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}

      {open && (
        <div className="space-y-4 border-t border-border px-4 py-3.5">
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Layers
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(LAYER_LABEL) as (keyof LayerVisibility)[]).map((k) => (
                <Button variant="ghost" size="sm"
                  key={k}
                  type="button"
                  aria-pressed={layers[k]}
                  onClick={() => onLayersChange({ ...layers, [k]: !layers[k] })}
                  className={cn(
                    "h-auto rounded-sm border px-2 py-1 text-xs transition-colors",
                    layers[k]
                      ? "border-primary bg-primary/15 text-primary hover:bg-primary/25 hover:text-primary"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {LAYER_LABEL[k]}
                </Button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Kind</p>
            <div className="space-y-0.5">
              {ENTITY_TYPES.map((t) => {
                const on = filters.types.length === 0 || filters.types.includes(t);
                return (
                  <Button variant="ghost" size="sm"
                    key={t}
                    type="button"
                    aria-pressed={filters.types.includes(t)}
                    onClick={() => onChange({ ...filters, types: toggle(filters.types, t) })}
                    className={cn(
                      "h-auto flex w-full justify-start items-center gap-2.5 rounded-sm px-1.5 py-1 text-left text-sm transition-opacity hover:bg-accent/60",
                      !on && "opacity-40",
                    )}
                  >
                    <TypeGlyph type={t} />
                    <span className="flex-1">{ENTITY_TYPE_LABEL[t]}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">{typeCounts[t]}</span>
                  </Button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Scope
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SCOPE_STATUSES.map((v) => (
                <Button variant="ghost" size="sm"
                  key={v}
                  type="button"
                  aria-pressed={filters.scope.includes(v)}
                  onClick={() => onChange({ ...filters, scope: toggle(filters.scope, v) })}
                  className={cn(
                    "h-auto rounded-sm border px-2 py-1 text-xs transition-colors",
                    filters.scope.includes(v)
                      ? "border-primary bg-primary/15 text-primary hover:bg-primary/25 hover:text-primary"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {SCOPE_LABEL[v]}
                </Button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
              Boundary entities sit at the edge of the Bronze Age world or its ontology.
            </p>
          </div>
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Evidence
            </p>
            <div className="flex flex-wrap gap-1.5">
              {EVIDENCE_LEVELS.map((v) => (
                <Button variant="ghost" size="sm"
                  key={v}
                  type="button"
                  aria-pressed={filters.evidence.includes(v)}
                  onClick={() => onChange({ ...filters, evidence: toggle(filters.evidence, v) })}
                  className={cn(
                    "h-auto rounded-sm border px-2 py-1 text-xs transition-colors",
                    filters.evidence.includes(v)
                      ? "border-primary bg-primary/15 text-primary hover:bg-primary/25 hover:text-primary"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {EVIDENCE_LABEL[v]}
                </Button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
        <span data-testid="result-count">
          <span className="font-medium text-foreground">{count}</span> of {total} on map
        </span>
        {(filters.search || filters.types.length > 0 || filters.evidence.length > 0 || filters.scope.length > 0) && (
          <Button variant="ghost" size="sm"
            type="button"
            className="h-auto p-0 text-xs underline-offset-4 hover:text-foreground hover:underline"
            onClick={() => onChange({ ...filters, search: "", types: [], evidence: [], scope: [] })}
          >
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}

const TICKS = [3000, 2500, 2000, 1500, 1000];

export function Timeline({
  from,
  to,
  onChange,
  embedded = false,
}: {
  from: number;
  to: number;
  onChange: (from: number, to: number) => void;
  embedded?: boolean;
}) {
  const span = TIMELINE_MIN_BCE - TIMELINE_MAX_BCE;
  const pos = (bce: number) => `${((TIMELINE_MIN_BCE - bce) / span) * 100}%`;
  const full = from === TIMELINE_MIN_BCE && to === TIMELINE_MAX_BCE;
  return (
    <div className={cn("atlas-panel atlas-timeline pointer-events-auto px-5 pb-3 pt-3 sm:px-7", !embedded && "rounded-md border border-border bg-glass shadow-atlas-panel backdrop-blur-md")}>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Time window</p>
        <p className="font-serif text-lg tabular-nums leading-none sm:text-xl" data-testid="timeline-range">
          {from} <span className="text-muted-foreground">–</span> {to}{" "}
          <span className="font-sans text-xs text-muted-foreground">BCE</span>
        </p>
        <Button variant="ghost" size="sm"
          type="button"
          disabled={full}
          onClick={() => onChange(TIMELINE_MIN_BCE, TIMELINE_MAX_BCE)}
          className="h-auto p-0 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-40 disabled:hover:no-underline"
        >
          Show all
        </Button>
      </div>
      <div className="relative pb-5">
        <SliderPrimitive.Root
          className="relative flex h-6 w-full touch-none select-none items-center"
          min={-TIMELINE_MIN_BCE}
          max={-TIMELINE_MAX_BCE}
          step={25}
          minStepsBetweenThumbs={2}
          value={[-from, -to]}
          onValueChange={([a, b]) => { if (a !== undefined && b !== undefined) onChange(-a, -b); }}
        >
          <SliderPrimitive.Track className="relative h-[3px] w-full grow bg-border">
            <SliderPrimitive.Range className="absolute h-full bg-primary/80" />
          </SliderPrimitive.Track>
          {["Start of window", "End of window"].map((l) => (
            <SliderPrimitive.Thumb
              key={l}
              aria-label={l}
              className="block h-5 w-2.5 cursor-grab rounded-[2px] border border-primary bg-primary shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
            />
          ))}
        </SliderPrimitive.Root>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 text-[10px] tabular-nums text-muted-foreground">
          {[TIMELINE_MIN_BCE, ...TICKS, TIMELINE_MAX_BCE].map((t, i, a) => (
            <span
              key={t}
              className={cn("absolute", i === 1 && "hidden sm:inline", i === 0 ? "" : i === a.length - 1 ? "-translate-x-full" : "-translate-x-1/2")}
              style={{ left: pos(t) }}
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Legend() {
  const [open, setOpen] = useState(false);
  return (
    <div className="atlas-panel pointer-events-auto max-w-[260px] rounded-md border border-border bg-glass text-xs shadow-atlas-panel backdrop-blur-md">
      <Button variant="ghost" size="sm"
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="h-auto flex w-full justify-start items-center justify-between gap-6 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground"
      >
        Legend {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
      </Button>
      <p className="border-t border-border px-3 py-2 leading-snug text-muted-foreground">
        Movement paths are schematic representations of sourced historical interpretations, not exact routes.
      </p>
      {open && (
        <div className="space-y-3 border-t border-border px-3 py-3">
          <ul className="space-y-1">
            {ENTITY_TYPES.map((t) => (
              <li key={t} className="flex items-center gap-2">
                <TypeGlyph type={t} /> {ENTITY_TYPE_LABEL[t]}
              </li>
            ))}
          </ul>
          <div>
            <p className="mb-1 text-muted-foreground">Evidence shown by opacity</p>
            <div className="flex items-center gap-3">
              {(["green", "yellow", "red"] as const).map((v) => (
                <span key={v} className="flex items-center gap-1.5">
                  <span className="tl-mark pointer-events-none !h-4 !w-4" data-type="society" data-evidence={v}>
                    <span className="tl-mark-shape" />
                  </span>
                  {v === "green" ? "Strong" : v === "yellow" ? "Debated" : "Weak"}
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <p className="flex items-center gap-2"><span className="inline-block h-1.5 w-6 rounded-full bg-type-society/60" /> Population-linked expansion</p>
            <p className="flex items-center gap-2"><span className="inline-block w-6 border-t-2 border-dotted border-foreground/70" /> Cultural spread (not migration)</p>
            <p className="flex items-center gap-2"><span className="inline-block w-6 border-t border-dashed border-foreground/60" /> Proposed migration (tentative)</p>
            <p className="flex items-center gap-2"><span className="inline-block h-2.5 w-6 rounded-full bg-type-culture/40 blur-[1px]" /> Contact / interaction (undirected)</p>
            <p className="flex items-center gap-2"><span className="inline-block w-6 border-t border-muted-foreground/70" /> Relationship (not movement)</p>
          </div>
          <p className="leading-relaxed text-muted-foreground">
            Points are approximate regional anchors, not borders. Archaeological cultures, languages,
            populations and societies are distinct constructs — visual proximity does not imply identity.
            Contact indicates evidence of interaction; it does not imply migration or directional influence.
          </p>
        </div>
      )}
    </div>
  );
}
