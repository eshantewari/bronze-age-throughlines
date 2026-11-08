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
  sources: { id: number; title: string; citation_detail: string | null }[];
}

/** Forward edges use display_name; when the entity is the object, use inverse_display_name. */
export function relationshipLabel(
  type: { display_name: string; inverse_display_name: string | null },
  entityIsSubject: boolean,
): string {
  if (entityIsSubject) return type.display_name;
  return type.inverse_display_name ?? type.display_name;
}

export async function fetchRelationships(entityId: string): Promise<RelationshipView[]> {
  const { data, error } = await supabase
    .from("relationship_assertions")
    .select(
      `id, subject_entity_id, object_entity_id, start_year_bce, end_year_bce, evidence_quality, provenance_confidence, qualification, notes,
       relationship_types(display_name, inverse_display_name),
       subject:ontology_entities!relationship_assertions_subject_entity_id_fkey(id, canonical_name, entity_type),
       object:ontology_entities!relationship_assertions_object_entity_id_fkey(id, canonical_name, entity_type),
       relationship_sources(citation_detail, sources(id, title))`,
    )
    .or(`subject_entity_id.eq.${entityId},object_entity_id.eq.${entityId}`);
  if (error) throw new Error(error.message);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((r: any) => {
    const isSubject = r.subject_entity_id === entityId;
    return {
      id: r.id,
      label: r.relationship_types ? relationshipLabel(r.relationship_types, isSubject) : "Related",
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
        citation_detail: s.citation_detail,
      })),
    };
  });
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

export interface Filters {
  search: string;
  types: EntityType[];
  evidence: EvidenceQuality[];
  confidence: ConfidenceLevel[];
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
  fromBce: null,
  toBce: null,
};

/** Pure, client-side filter. Empty filter groups match everything. */
export function filterEntities(entities: Entity[], f: Filters): Entity[] {
  const q = f.search.trim().toLowerCase();
  return entities.filter((e) => {
    if (q) {
      const hay = [e.canonical_name, ...e.names.map((n) => n.name)].map((s) => s.toLowerCase());
      if (!hay.some((s) => s.includes(q))) return false;
    }
    if (f.types.length && !f.types.includes(e.entity_type)) return false;
    if (f.evidence.length && (!e.entity_evidence_quality || !f.evidence.includes(e.entity_evidence_quality)))
      return false;
    if (
      f.confidence.length &&
      (!e.provenance_confidence || !f.confidence.includes(e.provenance_confidence))
    )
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
  return (data ?? []).filter((r: any) => r.sources).map((r: any) => ({ ...r.sources, citation_detail: r.citation_detail }));
}

export const entitySourcesQuery = (id: string) =>
  queryOptions({ queryKey: ["entity-sources", id], queryFn: () => fetchEntitySources(id), staleTime: 60_000 });

export const TIMELINE_MIN_BCE = 3300;
export const TIMELINE_MAX_BCE = 500;
