DROP POLICY IF EXISTS "Public read" ON public.lh_experiences;
CREATE POLICY "Public read" ON public.lh_experiences FOR SELECT TO anon, authenticated USING (status = 'published');