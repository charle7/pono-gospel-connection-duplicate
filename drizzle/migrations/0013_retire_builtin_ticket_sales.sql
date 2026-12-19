CREATE OR REPLACE FUNCTION public.block_builtin_orders_for_snappystub() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'Tickets are sold only through SnappyStub. The built-in checkout is no longer available.';
END $$;
CREATE OR REPLACE FUNCTION public.admin_generate_synthetic(p_count integer) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  RAISE EXCEPTION 'Sample sales generation is disabled because all ticket sales use SnappyStub.';
END $$;
COMMENT ON FUNCTION public.admin_generate_synthetic(integer) IS 'DEPRECATED: all ticket sales use SnappyStub; existing sample sales can still be removed.';