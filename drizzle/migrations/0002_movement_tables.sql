create table if not exists public.movement_types (
  id text primary key, display_name text not null, description text not null,
  default_visual_style text, is_active boolean not null default true);
create table if not exists public.movement_assertions (
  id bigserial primary key, movement_key text not null unique,
  entity_id text not null references public.ontology_entities(id) on delete cascade,
  movement_type_id text not null references public.movement_types(id),
  origin_place_id text references public.places(id),
  destination_place_id text references public.places(id),
  start_year_bce integer, end_year_bce integer,
  evidence_quality public.evidence_quality, provenance_confidence public.confidence_level,
  qualification text, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (start_year_bce is null or end_year_bce is null or start_year_bce >= end_year_bce));
create table if not exists public.movement_sources (
  movement_assertion_id bigint not null references public.movement_assertions(id) on delete cascade,
  source_id bigint not null references public.sources(id),
  citation_detail text, support_type text, notes text,
  primary key (movement_assertion_id, source_id));
create index if not exists idx_movement_entity on public.movement_assertions(entity_id);
create index if not exists idx_movement_dates on public.movement_assertions(start_year_bce, end_year_bce);
create index if not exists idx_movement_origin on public.movement_assertions(origin_place_id);
create index if not exists idx_movement_destination on public.movement_assertions(destination_place_id);
grant select on public.movement_types, public.movement_assertions, public.movement_sources to anon, authenticated;
grant all on public.movement_types, public.movement_assertions, public.movement_sources to service_role;
alter table public.movement_types enable row level security;
alter table public.movement_assertions enable row level security;
alter table public.movement_sources enable row level security;
create policy "Public read" on public.movement_types for select to anon, authenticated using (true);
create policy "Public read" on public.movement_assertions for select to anon, authenticated using (true);
create policy "Public read" on public.movement_sources for select to anon, authenticated using (true);