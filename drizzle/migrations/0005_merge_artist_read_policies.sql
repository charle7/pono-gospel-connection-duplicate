DROP POLICY "Public reads published artists" ON public.artists;
DROP POLICY "Admins read all artists" ON public.artists;

CREATE POLICY "Public reads published artists"
ON public.artists FOR SELECT TO anon
USING (publication_status = 'published');

CREATE POLICY "Authenticated reads artist profiles"
ON public.artists FOR SELECT TO authenticated
USING (publication_status = 'published' OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));