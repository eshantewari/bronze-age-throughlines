import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Enums = Database["public"]["Enums"];
export type EntityType = Enums["entity_type"];
export type EvidenceQuality = Enums["evidence_quality"];
export type ConfidenceLevel = Enums["confidence_level"];
export type NameType = Enums["entity_name_type"];

export const ENTITY_TYPES: EntityType[] = [
  "language",
  "archaeological_culture",
  "society",
  "historical_population",
  "umbrella_term",
];
export const EVIDENCE_LEVELS: EvidenceQuality[] = ["green", "yellow", "red"];
export const CONFIDENCE_LEVELS: ConfidenceLevel[] = ["high", "medium", "low"];

export const ENTITY_TYPE_LABEL: Record<EntityType, string> = {
  language: "Language",
  archaeological_culture: "Archaeological culture",
  society: "Society",
  historical_population: "Historical population",
  umbrella_term: "Umbrella term",
};

export const EVIDENCE_LABEL: Record<EvidenceQuality, string> = {
  green: "Strong evidence",
  yellow: "Debated / uncertain",
  red: "Weak / problematic",
};

export const NAME_TYPE_LABEL: Record<NameType, string> = {
  canonical: "Canonical",
  alternate_spelling: "Alternate spellings",
  endonym: "Endonyms",
  exonym: "Exonyms",
  abbreviation: "Abbreviations",
  legacy_term: "Legacy terms",
  historiographic_label: "Historiographic labels",
  contested_label: "Contested labels",
  deprecated_term: "Deprecated terms",
};

export interface EntityName {
  id: number;
  name: string;
  name_type: NameType;
  is_preferred: boolean;
  notes: string | null;
}

export interface PlaceLink {
  id: number;
  place_id: string;
  place_name: string;
  place_type: string | null;
  lat: number | null;
  lon: number | null;
  relationship_type: string;
  start_year_bce: number | null;
  end_year_bce: number | null;
  qualification: string | null;
  notes: string | null;
}

export interface Entity {
  id: string;
  canonical_name: string;
  entity_type: EntityType;
  subtype: string | null;
  attestation_status: string | null;
  start_year_bce: number | null;
  end_year_bce: number | null;
  scope_status: string | null;
  entity_evidence_quality: EvidenceQuality | null;
  provenance_confidence: ConfidenceLevel | null;
  notes: string | null;
  names: EntityName[];
  places: PlaceLink[];
}

const ENTITY_SELECT = `id, canonical_name, entity_type, subtype, attestation_status, start_year_bce, end_year_bce,
  scope_status, entity_evidence_quality, provenance_confidence, notes,
  entity_names(id, name, name_type, is_preferred, notes),
  entity_place_assertions(id, place_id, relationship_type, start_year_bce, end_year_bce, qualification, notes, places(canonical_name, place_type, map_lat, map_lon))`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toEntity(row: any): Entity {
  const { entity_names, entity_place_assertions, ...rest } = row;
  return {
    ...rest,
    names: entity_names ?? [],
    places: (entity_place_assertions ?? []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ({ places, ...p }: any) => ({
        ...p,
        place_name: places?.canonical_name ?? p.place_id,
        place_type: places?.place_type ?? null,
        lat: places?.map_lat ?? null,
        lon: places?.map_lon ?? null,
      }),
    ),
  };
}

export async function fetchEntities(): Promise<Entity[]> {
  const { data, error } = await supabase
    .from("ontology_entities")
    .select(ENTITY_SELECT)
    .order("start_year_bce", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(toEntity);
}

export async function fetchEntity(id: string): Promise<Entity | null> {
  const { data, error } = await supabase
    .from("ontology_entities")
    .select(ENTITY_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toEntity(data) : null;
}

/** Contact assertions are undirected relationships in these families — never movement. */
export const CONTACT_FAMILIES = [
  "archaeological_contact",
  "trade_exchange",
  "diplomatic_contact",
  "military_contact",
  "cultural_interaction",
  "technological_exchange",
] as const;
export type ContactFamily = (typeof CONTACT_FAMILIES)[number];
export const CONTACT_FAMILY_SET: ReadonlySet<string> = new Set(CONTACT_FAMILIES);

/** A citation attached to an assertion: the source plus any row-level detail. */
export interface SourceRef {
  id: number;
  title: string;
  authors: string | null;
  publication_year: number | null;
  url: string | null;
  citation_detail: string | null;
}

export interface ContactView {
  id: number;
  family: ContactFamily;
  label: string;
  a: { id: string; canonical_name: string };
  b: { id: string; canonical_name: string };
  start_year_bce: number | null;
  end_year_bce: number | null;
  evidence_quality: EvidenceQuality | null;
  provenance_confidence: ConfidenceLevel | null;
  qualification: string | null;
  notes: string | null;
  sources: SourceRef[];
}

export async function fetchContacts(): Promise<ContactView[]> {
  const { data, error } = await supabase
    .from("relationship_assertions")
    .select(
      `id, subject_entity_id, object_entity_id, start_year_bce, end_year_bce, evidence_quality, provenance_confidence, qualification, notes,
       relationship_types!inner(display_name, relationship_family),
       subject:ontology_entities!relationship_assertions_subject_entity_id_fkey(id, canonical_name),
       object:ontology_entities!relationship_assertions_object_entity_id_fkey(id, canonical_name),
       relationship_sources(citation_detail, sources(id, title, authors, publication_year, url))`,
    )
    .in("relationship_types.relationship_family", [...CONTACT_FAMILIES]);
  if (error) throw new Error(error.message);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((r: any) => ({
    id: r.id,
    family: r.relationship_types.relationship_family as ContactFamily,
    label: r.relationship_types.display_name,
    a: r.subject,
    b: r.object,
    start_year_bce: r.start_year_bce,
    end_year_bce: r.end_year_bce,
    evidence_quality: r.evidence_quality,
    provenance_confidence: r.provenance_confidence,
    qualification: r.qualification,
    notes: r.notes,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sources: (r.relationship_sources ?? [])
      .filter((s: any) => s.sources)
      .map((s: any) => ({
        id: s.sources.id,
        title: s.sources.title,
        authors: s.sources.authors ?? null,
        publication_year: s.sources.publication_year ?? null,
        url: s.sources.url ?? null,
        citation_detail: s.citation_detail,
      })),
  }));
}

export const contactsQuery = () =>
  queryOptions({ queryKey: ["contacts"], queryFn: fetchContacts, staleTime: 60_000 });

/** Map layer visibility. Entities are the base historical layer. */
export interface LayerVisibility {
  entities: boolean;
  contacts: boolean;
  movements: boolean;
  relationships: boolean;
  /** HYDE population-density backdrop; off by default. */
  density: boolean;
}
export const DEFAULT_LAYERS: LayerVisibility = {
  entities: true,
  contacts: true,
  movements: true,
  relationships: true,
  density: false,
};

export interface RelationshipView {
  id: number;
  label: string;
  direction: "forward" | "inverse";
  other: { id: string; canonical_name: string; entity_type: EntityType };
  start_year_bce: number | null;
  end_year_bce: number | null;
  evidence_quality: EvidenceQuality | null;
  provenance_confidence: ConfidenceLevel | null;
  qualification: string | null;
  notes: string | null;
  sources: SourceRef[];
}

/** Forward edges use display_name; when the entity is the object, use inverse_display_name. */
export function relationshipLabel(
  type: { display_name: string; inverse_display_name: string | null },
  entityIsSubject: boolean,
): string {
  if (entityIsSubject) return type.display_name;
  return type.inverse_display_name ?? type.display_name;
}

/**
 * Chronological ordering: earliest date first (BCE: bigger number = earlier).
 * Undated assertions sort last, after every dated one.
 */
export function sortByChronology<
  T extends { start_year_bce: number | null; end_year_bce: number | null },
>(items: T[]): T[] {
  const earliest = (i: T) => i.start_year_bce ?? i.end_year_bce;
  return [...items].sort((a, b) => {
    const ea = earliest(a);
    const eb = earliest(b);
    if (ea === null && eb === null) return 0;
    if (ea === null) return 1;
    if (eb === null) return -1;
    return eb - ea;
  });
}

export async function fetchRelationships(entityId: string): Promise<RelationshipView[]> {
  const { data, error } = await supabase
    .from("relationship_assertions")
    .select(
      `id, subject_entity_id, object_entity_id, start_year_bce, end_year_bce, evidence_quality, provenance_confidence, qualification, notes,
       relationship_types(display_name, inverse_display_name, relationship_family),
       subject:ontology_entities!relationship_assertions_subject_entity_id_fkey(id, canonical_name, entity_type),
       object:ontology_entities!relationship_assertions_object_entity_id_fkey(id, canonical_name, entity_type),
       relationship_sources(citation_detail, sources(id, title, authors, publication_year, url))`,
    )
    .or(`subject_entity_id.eq.${entityId},object_entity_id.eq.${entityId}`);
  if (error) throw new Error(error.message);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return sortByChronology(
    (data ?? [])
      .filter((r: any) => !CONTACT_FAMILY_SET.has(r.relationship_types?.relationship_family))
      .map((r: any) => {
        const isSubject = r.subject_entity_id === entityId;
        return {
          id: r.id,
          label: r.relationship_types
            ? relationshipLabel(r.relationship_types, isSubject)
            : "Related",
          direction: isSubject ? "forward" : "inverse",
          other: isSubject ? r.object : r.subject,
          start_year_bce: r.start_year_bce,
          end_year_bce: r.end_year_bce,
          evidence_quality: r.evidence_quality,
          provenance_confidence: r.provenance_confidence,
          qualification: r.qualification,
          notes: r.notes,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          sources: (r.relationship_sources ?? []).map((s: any) => ({
            id: s.sources?.id,
            title: s.sources?.title ?? "Untitled source",
            authors: s.sources?.authors ?? null,
            publication_year: s.sources?.publication_year ?? null,
            url: s.sources?.url ?? null,
            citation_detail: s.citation_detail,
          })),
        };
      }),
  );
}

export const entitiesQuery = () =>
  queryOptions({ queryKey: ["entities"], queryFn: fetchEntities, staleTime: 60_000 });
export const entityQuery = (id: string) =>
  queryOptions({ queryKey: ["entity", id], queryFn: () => fetchEntity(id), staleTime: 60_000 });
export const relationshipsQuery = (id: string) =>
  queryOptions({
    queryKey: ["relationships", id],
    queryFn: () => fetchRelationships(id),
    staleTime: 60_000,
  });

export type ScopeStatus = "core" | "boundary";
export const SCOPE_STATUSES: ScopeStatus[] = ["core", "boundary"];
export const SCOPE_LABEL: Record<ScopeStatus, string> = {
  core: "Core",
  boundary: "Boundary",
};

/** Supplemental candidate entities use 100-series IDs (e.g. P101) in the V0.1 seed. */
export function isSupplementalCandidate(e: { id: string }): boolean {
  return /^[LASPU]1\d\d$/.test(e.id);
}

export interface Filters {
  search: string;
  types: EntityType[];
  evidence: EvidenceQuality[];
  confidence: ConfidenceLevel[];
  scope: ScopeStatus[];
  /** Earliest BCE year (larger number). */
  fromBce: number | null;
  /** Latest BCE year (smaller number). */
  toBce: number | null;
}

export const EMPTY_FILTERS: Filters = {
  search: "",
  types: [],
  evidence: [],
  confidence: [],
  scope: [],
  fromBce: null,
  toBce: null,
};

/** Incomplete spans are a single known date, never an invented lifespan. */
export function activeAtYear(start: number | null, end: number | null, year: number): boolean {
  return overlapsWindow(start, end, year, year);
}

export function filterEntitiesAtYear(entities: Entity[], filters: Filters, year: number): Entity[] {
  return filterEntities(entities, { ...filters, fromBce: year, toBce: year });
}

/** Pure, client-side filter. Empty filter groups match everything. */
export function filterEntities(entities: Entity[], f: Filters): Entity[] {
  const q = f.search.trim().toLowerCase();
  return entities.filter((e) => {
    if (q) {
      const hay = [e.canonical_name, ...e.names.map((n) => n.name)].map((s) => s.toLowerCase());
      if (!hay.some((s) => s.includes(q))) return false;
    }
    if (f.types.length && !f.types.includes(e.entity_type)) return false;
    if (
      f.evidence.length &&
      (!e.entity_evidence_quality || !f.evidence.includes(e.entity_evidence_quality))
    )
      return false;
    if (
      f.confidence.length &&
      (!e.provenance_confidence || !f.confidence.includes(e.provenance_confidence))
    )
      return false;
    if (f.scope.length && (!e.scope_status || !f.scope.includes(e.scope_status as ScopeStatus)))
      return false;
    // Overlap test in BCE (bigger = earlier). Entity span: start (earliest) .. end (latest).
    if (f.fromBce !== null || f.toBce !== null) {
      const start = e.start_year_bce ?? e.end_year_bce;
      const end = e.end_year_bce ?? e.start_year_bce;
      if (start === null || end === null) return false;
      if (f.toBce !== null && start < f.toBce) return false;
      if (f.fromBce !== null && end > f.fromBce) return false;
    }
    return true;
  });
}

export function formatBce(start: number | null, end: number | null): string {
  if (start === null && end === null) return "Dates not recorded";
  if (start !== null && end !== null) return `c. ${start}–${end} BCE`;
  return `c. ${start ?? end} BCE`;
}

export function groupNames(names: EntityName[]): [NameType, EntityName[]][] {
  const order = Object.keys(NAME_TYPE_LABEL) as NameType[];
  const map = new Map<NameType, EntityName[]>();
  for (const n of names) map.set(n.name_type, [...(map.get(n.name_type) ?? []), n]);
  return order.filter((t) => map.has(t)).map((t) => [t, map.get(t)!]);
}

export interface EntitySource {
  id: number;
  title: string;
  authors: string | null;
  publication_year: number | null;
  citation_detail: string | null;
  url: string | null;
}

export async function fetchEntitySources(entityId: string): Promise<EntitySource[]> {
  const { data, error } = await supabase
    .from("entity_sources")
    .select("citation_detail, sources(id, title, authors, publication_year, url)")
    .eq("entity_id", entityId);
  if (error) throw new Error(error.message);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? [])
    .filter((r: any) => r.sources)
    .map((r: any) => ({ ...r.sources, citation_detail: r.citation_detail }));
}

export const entitySourcesQuery = (id: string) =>
  queryOptions({
    queryKey: ["entity-sources", id],
    queryFn: () => fetchEntitySources(id),
    staleTime: 60_000,
  });

export const TIMELINE_MIN_BCE = 3300;
export const TIMELINE_MAX_BCE = 500;

export type MovementStyle = "solid_arrow" | "soft_arrow" | "dashed_arrow" | "dotted_arrow";

export interface MovementPlace {
  id: string;
  name: string;
  lat: number | null;
  lon: number | null;
}

export interface Movement {
  id: number;
  key: string;
  entity_id: string;
  type_id: string;
  type_label: string;
  style: MovementStyle;
  origin: MovementPlace | null;
  destination: MovementPlace | null;
  start_year_bce: number | null;
  end_year_bce: number | null;
  evidence_quality: EvidenceQuality | null;
  provenance_confidence: ConfidenceLevel | null;
  qualification: string | null;
  notes: string | null;
  sources: SourceRef[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toPlace(p: any): MovementPlace | null {
  return p ? { id: p.id, name: p.canonical_name, lat: p.map_lat, lon: p.map_lon } : null;
}

export async function fetchMovements(): Promise<Movement[]> {
  const { data, error } = await supabase.from("movement_assertions").select(
    `id, movement_key, entity_id, movement_type_id, start_year_bce, end_year_bce, evidence_quality, provenance_confidence, qualification, notes,
       movement_types(display_name, default_visual_style),
       origin:places!movement_assertions_origin_place_id_fkey(id, canonical_name, map_lat, map_lon),
       destination:places!movement_assertions_destination_place_id_fkey(id, canonical_name, map_lat, map_lon),
       movement_sources(citation_detail, sources(id, title, authors, publication_year, url))`,
  );
  if (error) throw new Error(error.message);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((r: any) => ({
    id: r.id,
    key: r.movement_key,
    entity_id: r.entity_id,
    type_id: r.movement_type_id,
    type_label: r.movement_types?.display_name ?? r.movement_type_id,
    style: (r.movement_types?.default_visual_style ?? "dashed_arrow") as MovementStyle,
    origin: toPlace(r.origin),
    destination: toPlace(r.destination),
    start_year_bce: r.start_year_bce,
    end_year_bce: r.end_year_bce,
    evidence_quality: r.evidence_quality,
    provenance_confidence: r.provenance_confidence,
    qualification: r.qualification,
    notes: r.notes,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sources: (r.movement_sources ?? [])
      .filter((s: any) => s.sources)
      .map((s: any) => ({
        id: s.sources.id,
        title: s.sources.title,
        authors: s.sources.authors ?? null,
        publication_year: s.sources.publication_year ?? null,
        url: s.sources.url ?? null,
        citation_detail: s.citation_detail,
      })),
  }));
}

export const movementsQuery = () =>
  queryOptions({ queryKey: ["movements"], queryFn: fetchMovements, staleTime: 60_000 });

/** True when a dated span overlaps the timeline window (BCE: bigger = earlier). Undated spans never match. */
export function overlapsWindow(
  start: number | null,
  end: number | null,
  fromBce: number | null,
  toBce: number | null,
): boolean {
  const s = start ?? end;
  const e = end ?? start;
  if (s === null || e === null) return false;
  if (toBce !== null && s < toBce) return false;
  if (fromBce !== null && e > fromBce) return false;
  return true;
}

/** A HYDE population-density snapshot with a downloadable GeoJSON asset. */
export interface DensitySnapshot {
  id: number;
  year_bce: number;
  source_dataset: string;
  asset_url: string;
}

async function fetchDensitySnapshots(): Promise<DensitySnapshot[]> {
  const { data, error } = await supabase
    .from("population_density_snapshots")
    .select("id, year_bce, source_dataset, asset_url")
    .not("asset_url", "is", null)
    .order("year_bce", { ascending: false });
  if (error) throw error;
  return (data ?? []) as DensitySnapshot[];
}

export const densitySnapshotsQuery = () =>
  queryOptions({ queryKey: ["density-snapshots"], queryFn: fetchDensitySnapshots, staleTime: 60_000 });

/**
 * Nearest density snapshot to the timeline window midpoint. The atlas never
 * interpolates between snapshots — it always shows one real modeled year.
 */
export function nearestDensitySnapshot(
  snaps: DensitySnapshot[],
  fromBce: number | null,
  toBce: number | null,
): DensitySnapshot | null {
  if (!snaps.length) return null;
  const from = fromBce ?? TIMELINE_MIN_BCE;
  const to = toBce ?? TIMELINE_MAX_BCE;
  const mid = (from + to) / 2;
  return snaps.reduce((best, s) =>
    Math.abs(s.year_bce - mid) < Math.abs(best.year_bce - mid) ? s : best,
  );
}

/** Average of an entity's mapped place anchors, or null. */
export function entityAnchor(e: Entity): [number, number] | null {
  const pts = e.places.filter((p) => p.lat !== null && p.lon !== null);
  if (!pts.length) return null;
  return [
    pts.reduce((a, p) => a + p.lon!, 0) / pts.length,
    pts.reduce((a, p) => a + p.lat!, 0) / pts.length,
  ];
}
