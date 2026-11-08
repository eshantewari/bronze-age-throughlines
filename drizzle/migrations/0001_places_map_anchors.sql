alter table public.places
  add column if not exists map_lat double precision,
  add column if not exists map_lon double precision,
  add column if not exists map_anchor_note text;
create index if not exists idx_places_map_anchor on public.places(map_lat, map_lon);