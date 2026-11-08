import { useEffect, useState } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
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
};

export function ControlPanel({
  filters,
  onChange,
  count,
  total,
  typeCounts,
  layers,
  onLayersChange,
}: {
  filters: Filters;
  onChange: (f: Filters) => void;
  count: number;
  total: number;
  /** Visible entities per entity type, after the other filters. */
  typeCounts: Record<EntityType, number>;
  layers: LayerVisibility;
  onLayersChange: (l: LayerVisibility) => void;
}) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (window.innerWidth < 768) setOpen(false);
  }, []);
  return (
    <div className="pointer-events-auto w-[calc(100vw-2rem)] max-w-[300px] rounded-md border border-border bg-glass shadow-[0_10px_40px_-16px_oklch(0.2_0.02_60/0.35)] backdrop-blur-md">
      <div className="flex items-center justify-between px-4 pb-2 pt-3.5">
        <div>
          <p className="font-serif text-xl leading-none tracking-tight">
            THROUGH<span className="italic">lines</span>
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Bronze Age atlas</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="rounded-sm p-1 text-muted-foreground hover:text-foreground"
          aria-label={open ? "Collapse panel" : "Expand panel"}
        >
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      <div className="px-4 pb-3">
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
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onChange({ ...filters, search: "" })}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="space-y-4 border-t border-border px-4 py-3.5">
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Layers
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(LAYER_LABEL) as (keyof LayerVisibility)[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={layers[k]}
                  onClick={() => onLayersChange({ ...layers, [k]: !layers[k] })}
                  className={cn(
                    "rounded-sm border px-2 py-1 text-xs transition-colors",
                    layers[k]
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {LAYER_LABEL[k]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Kind</p>
            <div className="space-y-0.5">
              {ENTITY_TYPES.map((t) => {
                const on = filters.types.length === 0 || filters.types.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={filters.types.includes(t)}
                    onClick={() => onChange({ ...filters, types: toggle(filters.types, t) })}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-sm px-1.5 py-1 text-left text-sm transition-opacity hover:bg-accent/60",
                      !on && "opacity-40",
                    )}
                  >
                    <TypeGlyph type={t} />
                    <span className="flex-1">{ENTITY_TYPE_LABEL[t]}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">{typeCounts[t]}</span>
                  </button>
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
                <button
                  key={v}
                  type="button"
                  aria-pressed={filters.scope.includes(v)}
                  onClick={() => onChange({ ...filters, scope: toggle(filters.scope, v) })}
                  className={cn(
                    "rounded-sm border px-2 py-1 text-xs transition-colors",
                    filters.scope.includes(v)
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {SCOPE_LABEL[v]}
                </button>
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
                <button
                  key={v}
                  type="button"
                  aria-pressed={filters.evidence.includes(v)}
                  onClick={() => onChange({ ...filters, evidence: toggle(filters.evidence, v) })}
                  className={cn(
                    "rounded-sm border px-2 py-1 text-xs transition-colors",
                    filters.evidence.includes(v)
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {EVIDENCE_LABEL[v]}
                </button>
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
          <button
            type="button"
            className="underline-offset-4 hover:text-foreground hover:underline"
            onClick={() => onChange({ ...filters, search: "", types: [], evidence: [], scope: [] })}
          >
            Clear
          </button>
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
}: {
  from: number;
  to: number;
  onChange: (from: number, to: number) => void;
}) {
  const span = TIMELINE_MIN_BCE - TIMELINE_MAX_BCE;
  const pos = (bce: number) => `${((TIMELINE_MIN_BCE - bce) / span) * 100}%`;
  const full = from === TIMELINE_MIN_BCE && to === TIMELINE_MAX_BCE;
  return (
    <div className="pointer-events-auto rounded-md border border-border bg-glass px-5 pb-3 pt-3 shadow-[0_10px_40px_-16px_oklch(0.2_0.02_60/0.35)] backdrop-blur-md sm:px-7">
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Time window</p>
        <p className="font-serif text-lg tabular-nums leading-none sm:text-xl" data-testid="timeline-range">
          {from} <span className="text-muted-foreground">–</span> {to}{" "}
          <span className="font-sans text-xs text-muted-foreground">BCE</span>
        </p>
        <button
          type="button"
          disabled={full}
          onClick={() => onChange(TIMELINE_MIN_BCE, TIMELINE_MAX_BCE)}
          className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-40 disabled:hover:no-underline"
        >
          Show all
        </button>
      </div>
      <div className="relative pb-5">
        <SliderPrimitive.Root
          className="relative flex h-6 w-full touch-none select-none items-center"
          min={-TIMELINE_MIN_BCE}
          max={-TIMELINE_MAX_BCE}
          step={25}
          minStepsBetweenThumbs={2}
          value={[-from, -to]}
          onValueChange={([a, b]) => onChange(-a!, -b!)}
        >
          <SliderPrimitive.Track className="relative h-[3px] w-full grow bg-border">
            <SliderPrimitive.Range className="absolute h-full bg-foreground/80" />
          </SliderPrimitive.Track>
          {["Start of window", "End of window"].map((l) => (
            <SliderPrimitive.Thumb
              key={l}
              aria-label={l}
              className="block h-5 w-2.5 cursor-grab rounded-[2px] border border-foreground bg-background shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
            />
          ))}
        </SliderPrimitive.Root>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 text-[10px] tabular-nums text-muted-foreground">
          {[TIMELINE_MIN_BCE, ...TICKS, TIMELINE_MAX_BCE].map((t, i, a) => (
            <span
              key={t}
              className={cn("absolute", i === 0 ? "" : i === a.length - 1 ? "-translate-x-full" : "-translate-x-1/2")}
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
    <div className="pointer-events-auto max-w-[260px] rounded-md border border-border bg-glass text-xs shadow-[0_10px_40px_-16px_oklch(0.2_0.02_60/0.35)] backdrop-blur-md">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-6 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground"
      >
        Legend {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
      </button>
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
            <p className="flex items-center gap-2"><span className="inline-block h-1.5 w-6 rounded-full bg-evidence-green/60" /> Population-linked expansion</p>
            <p className="flex items-center gap-2"><span className="inline-block w-6 border-t-2 border-dotted border-foreground/70" /> Cultural spread (not migration)</p>
            <p className="flex items-center gap-2"><span className="inline-block w-6 border-t border-dashed border-foreground/60" /> Proposed migration (tentative)</p>
            <p className="flex items-center gap-2"><span className="inline-block h-2.5 w-6 rounded-full bg-muted-foreground/25 blur-[1px]" /> Contact / interaction (undirected)</p>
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
