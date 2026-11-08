create type public.entity_type as enum ('language','archaeological_culture','society','historical_population','umbrella_term');
create type public.evidence_quality as enum ('green','yellow','red');
create type public.confidence_level as enum ('high','medium','low');
create type public.entity_name_type as enum ('canonical','alternate_spelling','endonym','exonym','abbreviation','legacy_term','historiographic_label','contested_label','deprecated_term');

create table public.ontology_entities (
  id text primary key, canonical_name text not null, entity_type public.entity_type not null, subtype text, attestation_status text,
  start_year_bce integer, end_year_bce integer, scope_status text, entity_evidence_quality public.evidence_quality,
  provenance_confidence public.confidence_level, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint valid_bce_range check (start_year_bce is null or end_year_bce is null or start_year_bce >= end_year_bce));

create table public.entity_names (
  id bigserial primary key, entity_id text not null references public.ontology_entities(id) on delete cascade,
  name text not null, name_type public.entity_name_type not null, language_code text,
  is_preferred boolean not null default false, notes text, unique(entity_id, name, name_type));

create table public.places (
  id text primary key, canonical_name text not null unique, place_type text,
  parent_place_id text references public.places(id), notes text);

create table public.entity_place_assertions (
  id bigserial primary key, entity_id text not null references public.ontology_entities(id) on delete cascade,
  place_id text not null references public.places(id), relationship_type text not null default 'associated_with',
  start_year_bce integer, end_year_bce integer, evidence_quality public.evidence_quality,
  provenance_confidence public.confidence_level, qualification text, notes text,
  constraint valid_place_bce_range check (start_year_bce is null or end_year_bce is null or start_year_bce >= end_year_bce));

create table public.relationship_types (
  id text primary key, display_name text not null, inverse_display_name text,
  subject_entity_type public.entity_type not null, object_entity_type public.entity_type not null,
  relationship_family text not null, is_directional boolean not null default true, semantic_strength text,
  allows_time_scope boolean not null default true, allows_geo_scope boolean not null default true,
  description text, is_active boolean not null default true);

create table public.relationship_assertions (
  id bigserial primary key, subject_entity_id text not null references public.ontology_entities(id),
  relationship_type_id text not null references public.relationship_types(id),
  object_entity_id text not null references public.ontology_entities(id),
  start_year_bce integer, end_year_bce integer, geographic_scope_place_id text references public.places(id),
  evidence_quality public.evidence_quality, provenance_confidence public.confidence_level, qualification text, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint no_self_relationship check (subject_entity_id <> object_entity_id),
  constraint valid_relationship_bce_range check (start_year_bce is null or end_year_bce is null or start_year_bce >= end_year_bce));

create table public.sources (
  id bigserial primary key, citation_key text, title text not null, authors text, publication_year integer,
  publication_type text, publisher text, journal text, volume text, issue text, pages text, doi text, url text, notes text);

create table public.entity_sources (
  entity_id text not null references public.ontology_entities(id) on delete cascade,
  source_id bigint not null references public.sources(id), citation_detail text, support_type text, notes text,
  primary key (entity_id, source_id));

create table public.relationship_sources (
  relationship_assertion_id bigint not null references public.relationship_assertions(id) on delete cascade,
  source_id bigint not null references public.sources(id), citation_detail text, support_type text, notes text,
  primary key (relationship_assertion_id, source_id));

create index idx_entities_type on public.ontology_entities(entity_type);
create index idx_entities_dates on public.ontology_entities(start_year_bce, end_year_bce);
create index idx_names_entity on public.entity_names(entity_id);
create index idx_place_entity on public.entity_place_assertions(entity_id);
create index idx_rel_subject on public.relationship_assertions(subject_entity_id);
create index idx_rel_object on public.relationship_assertions(object_entity_id);
create index idx_rel_type on public.relationship_assertions(relationship_type_id);

do $$ declare t text; begin
  foreach t in array array['ontology_entities','entity_names','places','entity_place_assertions','relationship_types','relationship_assertions','sources','entity_sources','relationship_sources'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Public read" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;