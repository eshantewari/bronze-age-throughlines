DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.ontology_entities WHERE id = 'A003' AND entity_type::text = 'archaeological_culture') THEN
    RAISE EXCEPTION 'Preflight failed: canonical Bell Beaker archaeological culture A003 not found';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.lh_experiences (
  id text PRIMARY KEY,
  entity_id text NOT NULL REFERENCES public.ontology_entities(id) ON DELETE RESTRICT,
  title text NOT NULL, subtitle text, region_label text NOT NULL,
  start_year_bce integer NOT NULL, end_year_bce integer NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published')),
  editorial_note text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lh_exp_bce_order CHECK (start_year_bce >= end_year_bce)
);
CREATE TABLE IF NOT EXISTS public.lh_scenes (
  id text PRIMARY KEY,
  experience_id text NOT NULL REFERENCES public.lh_experiences(id) ON DELETE CASCADE,
  title text NOT NULL, description text, display_order integer NOT NULL DEFAULT 0,
  hero_media_id text,
  reconstruction_disclaimer text NOT NULL DEFAULT 'Interpretive reconstruction; not a photograph or exact recreation.',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.lh_media (
  id text PRIMARY KEY,
  media_kind text NOT NULL CHECK (media_kind IN ('artifact_photo','excavation_photo','site_plan','reconstruction','other')),
  title text NOT NULL,
  url text NOT NULL CHECK (url ~ '^https://[^[:space:]]+$'),
  source_page_url text NOT NULL CHECK (source_page_url ~ '^https://[^[:space:]]+$'),
  rights_holder text NOT NULL CHECK (length(trim(rights_holder)) > 0),
  license_name text NOT NULL CHECK (length(trim(license_name)) > 0),
  license_url text CHECK (license_url IS NULL OR license_url ~ '^https://[^[:space:]]+$'),
  attribution_text text NOT NULL CHECK (length(trim(attribution_text)) > 0),
  object_identifier text, object_findspot text, object_date_note text,
  review_status text NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','verified','rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.lh_assertions (
  id text PRIMARY KEY,
  experience_id text NOT NULL REFERENCES public.lh_experiences(id) ON DELETE CASCADE,
  statement text NOT NULL,
  evidence_class text NOT NULL CHECK (evidence_class IN ('direct','inferred','speculative')),
  geographic_scope text NOT NULL,
  start_year_bce integer, end_year_bce integer, qualification text,
  review_status text NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','verified','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lh_assertion_bce_order CHECK (start_year_bce IS NULL OR end_year_bce IS NULL OR start_year_bce >= end_year_bce)
);
CREATE TABLE IF NOT EXISTS public.lh_assertion_sources (
  assertion_id text NOT NULL REFERENCES public.lh_assertions(id) ON DELETE CASCADE,
  source_id bigint NOT NULL REFERENCES public.sources(id) ON DELETE RESTRICT,
  citation_detail text,
  PRIMARY KEY (assertion_id, source_id)
);
CREATE TABLE IF NOT EXISTS public.lh_hotspots (
  id text PRIMARY KEY,
  scene_id text NOT NULL REFERENCES public.lh_scenes(id) ON DELETE CASCADE,
  label text NOT NULL,
  x_percent numeric(5,2) NOT NULL CHECK (x_percent BETWEEN 0 AND 100),
  y_percent numeric(5,2) NOT NULL CHECK (y_percent BETWEEN 0 AND 100),
  summary text, display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.lh_hotspot_assertions (
  hotspot_id text NOT NULL REFERENCES public.lh_hotspots(id) ON DELETE CASCADE,
  assertion_id text NOT NULL REFERENCES public.lh_assertions(id) ON DELETE CASCADE,
  PRIMARY KEY (hotspot_id, assertion_id)
);
CREATE TABLE IF NOT EXISTS public.lh_hotspot_media (
  hotspot_id text NOT NULL REFERENCES public.lh_hotspots(id) ON DELETE CASCADE,
  media_id text NOT NULL REFERENCES public.lh_media(id) ON DELETE RESTRICT,
  display_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (hotspot_id, media_id)
);
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'lh_scenes_hero_media_fk' AND conrelid = 'public.lh_scenes'::regclass) THEN
  ALTER TABLE public.lh_scenes ADD CONSTRAINT lh_scenes_hero_media_fk
    FOREIGN KEY (hero_media_id) REFERENCES public.lh_media(id) ON DELETE SET NULL;
 END IF;
END $$;

CREATE INDEX IF NOT EXISTS lh_exp_entity_idx ON public.lh_experiences(entity_id,status);
CREATE INDEX IF NOT EXISTS lh_scenes_exp_idx ON public.lh_scenes(experience_id,display_order);
CREATE INDEX IF NOT EXISTS lh_assertions_exp_idx ON public.lh_assertions(experience_id,review_status);
CREATE INDEX IF NOT EXISTS lh_hotspots_scene_idx ON public.lh_hotspots(scene_id,display_order);

DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['lh_experiences','lh_scenes','lh_media','lh_assertions','lh_assertion_sources','lh_hotspots','lh_hotspot_assertions','lh_hotspot_media'] LOOP
  EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated',t);
  EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon, authenticated',t);
  EXECUTE format('GRANT ALL ON TABLE public.%I TO service_role',t);
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename=t AND policyname='Public read') THEN
    EXECUTE format('CREATE POLICY "Public read" ON public.%I FOR SELECT TO anon, authenticated USING (true)',t);
  END IF;
 END LOOP;
END $$;

REVOKE TRUNCATE, TRIGGER ON public.ontology_entities, public.sources, public.entity_sources,
  public.places, public.entity_place_assertions, public.entity_names FROM anon, authenticated;