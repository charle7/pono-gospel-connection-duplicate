DROP POLICY IF EXISTS "Anyone reads SnappyStub settings" ON public.snappystub_settings;

CREATE POLICY "Admin reads SnappyStub settings" ON public.snappystub_settings
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

REVOKE SELECT ON public.snappystub_settings FROM anon;
REVOKE SELECT (id, app_origin, grid_widget_id) ON public.snappystub_settings FROM anon;

CREATE OR REPLACE FUNCTION public.snappystub_public_settings()
RETURNS TABLE (app_origin text, grid_widget_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.app_origin, s.grid_widget_id FROM public.snappystub_settings s LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.snappystub_public_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.snappystub_public_settings() TO anon, authenticated, service_role;