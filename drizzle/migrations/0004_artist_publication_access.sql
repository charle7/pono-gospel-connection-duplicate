DROP POLICY "Public reads artists" ON public.artists;

CREATE POLICY "Public reads published artists"
ON public.artists FOR SELECT TO anon, authenticated
USING (publication_status = 'published');

CREATE POLICY "Admins read all artists"
ON public.artists FOR SELECT TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));