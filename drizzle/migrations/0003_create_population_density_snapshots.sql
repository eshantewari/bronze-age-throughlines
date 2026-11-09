create table if not exists public.population_density_snapshots (
  id bigserial primary key,
  year_bce integer not null unique,
  source_dataset text not null default 'HYDE 3.3',
  source_scenario text not null default 'baseline',
  spatial_resolution text not null default '1 degree aggregated from 5 arc-min HYDE grid',
  asset_url text,
  notes text,
  created_at timestamptz not null default now()
);

GRANT SELECT ON public.population_density_snapshots TO anon, authenticated;
GRANT ALL ON public.population_density_snapshots TO service_role;

ALTER TABLE public.population_density_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read" ON public.population_density_snapshots
  FOR SELECT TO anon, authenticated USING (true);