ALTER TABLE public.events
  ADD COLUMN ticketing_provider text NOT NULL DEFAULT 'builtin' CHECK (ticketing_provider IN ('builtin','snappystub')),
  ADD COLUMN snappystub_slug text UNIQUE,
  ADD COLUMN snappystub_url text,
  ADD COLUMN snappystub_synced_at timestamptz;

ALTER TABLE public.ticket_types
  ADD COLUMN currency text NOT NULL DEFAULT 'CAD' CHECK (currency ~ '^[A-Z]{3}$'),
  ADD COLUMN snappystub_ticket_type_id uuid UNIQUE;

CREATE TABLE public.snappystub_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  app_origin text NOT NULL DEFAULT 'https://snappy-ticket-sprout.lovable.app' CHECK (app_origin ~ '^https://[a-z0-9]([a-z0-9.-]*[a-z0-9])?$'),
  grid_widget_id uuid,
  last_synced_at timestamptz,
  last_sync_count integer,
  last_sync_error text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT (id, app_origin, grid_widget_id) ON public.snappystub_settings TO anon;
GRANT SELECT, UPDATE ON public.snappystub_settings TO authenticated;
GRANT ALL ON public.snappystub_settings TO service_role;
ALTER TABLE public.snappystub_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads SnappyStub settings" ON public.snappystub_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admin updates SnappyStub settings" ON public.snappystub_settings FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
INSERT INTO public.snappystub_settings (id) VALUES (true);

CREATE TABLE public.snappystub_orders (
  order_id uuid PRIMARY KEY,
  event_slug text NOT NULL,
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  status text NOT NULL CHECK (status IN ('paid','refunded')),
  currency text NOT NULL DEFAULT 'CAD',
  subtotal_minor integer NOT NULL DEFAULT 0,
  fees_minor integer NOT NULL DEFAULT 0,
  total_minor integer NOT NULL DEFAULT 0,
  tickets integer NOT NULL DEFAULT 0,
  widget_id uuid,
  paid_at timestamptz,
  refunded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX snappystub_orders_event_idx ON public.snappystub_orders (event_id);
CREATE INDEX snappystub_orders_created_idx ON public.snappystub_orders (created_at DESC);
GRANT SELECT ON public.snappystub_orders TO authenticated;
GRANT ALL ON public.snappystub_orders TO service_role;
ALTER TABLE public.snappystub_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin reads SnappyStub orders" ON public.snappystub_orders FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE TABLE public.snappystub_webhook_events (
  delivery_id text PRIMARY KEY CHECK (char_length(delivery_id) BETWEEN 1 AND 120),
  event_key text NOT NULL UNIQUE CHECK (char_length(event_key) BETWEEN 1 AND 160),
  event_type text NOT NULL,
  outcome text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.snappystub_webhook_events TO authenticated;
GRANT ALL ON public.snappystub_webhook_events TO service_role;
ALTER TABLE public.snappystub_webhook_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin reads SnappyStub notifications" ON public.snappystub_webhook_events FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

-- Records one verified notification exactly once and keeps the order summary current.
CREATE FUNCTION public.snappystub_record_webhook(p_delivery text, p_payload jsonb) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_type text := p_payload->>'type'; v_data jsonb := p_payload->'data'; v_status text; v_event uuid; v_rows integer;
  v_when timestamptz := to_timestamp((p_payload->>'created')::bigint);
BEGIN
  INSERT INTO public.snappystub_webhook_events (delivery_id, event_key, event_type, outcome)
  VALUES (p_delivery, p_payload->>'id', v_type, 'processed') ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows = 0 THEN RETURN 'duplicate'; END IF;
  IF v_type NOT IN ('order.paid', 'order.refunded') THEN
    UPDATE public.snappystub_webhook_events SET outcome = 'ignored' WHERE delivery_id = p_delivery;
    RETURN 'ignored';
  END IF;
  v_status := substring(v_type FROM 7);
  SELECT id INTO v_event FROM public.events WHERE snappystub_slug = v_data->>'event_slug';
  INSERT INTO public.snappystub_orders (order_id, event_slug, event_id, status, currency, subtotal_minor, fees_minor, total_minor, tickets, widget_id, paid_at, refunded_at)
  VALUES ((v_data->>'order_id')::uuid, v_data->>'event_slug', v_event, v_status, COALESCE(v_data->>'currency', 'CAD'),
    COALESCE((v_data->>'subtotal_minor')::integer, 0), COALESCE((v_data->>'fees_minor')::integer, 0), COALESCE((v_data->>'total_minor')::integer, 0),
    COALESCE((v_data->>'tickets')::integer, 0), NULLIF(v_data->>'widget_id', '')::uuid,
    CASE WHEN v_status = 'paid' THEN v_when END, CASE WHEN v_status = 'refunded' THEN v_when END)
  ON CONFLICT (order_id) DO UPDATE SET
    status = CASE WHEN snappystub_orders.status = 'refunded' THEN 'refunded' ELSE EXCLUDED.status END,
    paid_at = COALESCE(snappystub_orders.paid_at, EXCLUDED.paid_at),
    refunded_at = COALESCE(EXCLUDED.refunded_at, snappystub_orders.refunded_at),
    event_id = COALESCE(EXCLUDED.event_id, snappystub_orders.event_id),
    updated_at = now();
  RETURN 'processed';
END $$;
REVOKE EXECUTE ON FUNCTION public.snappystub_record_webhook(text, jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.snappystub_record_webhook(text, jsonb) TO service_role;

-- Applies the SnappyStub event feed: creates or updates events and their ticket tiers in one step.
CREATE FUNCTION public.snappystub_sync_events(p_events jsonb, p_origin text) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_e jsonb; v_t jsonb; v_event uuid; v_slug text; v_img text; v_count integer := 0; v_sort integer; v_avail integer;
  v_slugs text[] := '{}'; v_tiers uuid[];
BEGIN
  FOR v_e IN SELECT * FROM jsonb_array_elements(p_events) LOOP
    v_slug := v_e->>'slug';
    v_slugs := v_slugs || v_slug;
    v_img := v_e->>'image_url';
    IF v_img LIKE '/%' THEN v_img := p_origin || v_img; END IF;
    SELECT id INTO v_event FROM public.events WHERE snappystub_slug = v_slug;
    IF v_event IS NULL THEN
      INSERT INTO public.events (slug, title, category, city, province, venue, starts_at, ends_at, poster_url, banner_url, status,
        ticketing_provider, snappystub_slug, snappystub_url, snappystub_synced_at, is_demo, seed_batch)
      VALUES (CASE WHEN EXISTS (SELECT 1 FROM public.events WHERE slug = v_slug) THEN 'snappystub-' || v_slug ELSE v_slug END,
        v_e->>'title', COALESCE(v_e->>'category', 'Live Events'), COALESCE(v_e->>'city', ''), COALESCE(v_e->>'country_code', ''),
        COALESCE(v_e->>'venue_name', 'Venue to be announced'), (v_e->>'starts_at')::timestamptz, (v_e->>'ends_at')::timestamptz, v_img, v_img, 'published',
        'snappystub', v_slug, v_e->>'url', now(), false, 'snappystub')
      RETURNING id INTO v_event;
    ELSE
      UPDATE public.events SET title = v_e->>'title', category = COALESCE(v_e->>'category', category), city = COALESCE(v_e->>'city', city),
        province = COALESCE(v_e->>'country_code', province), venue = COALESCE(v_e->>'venue_name', venue),
        starts_at = (v_e->>'starts_at')::timestamptz, ends_at = (v_e->>'ends_at')::timestamptz,
        poster_url = COALESCE(v_img, poster_url), banner_url = COALESCE(v_img, banner_url),
        status = CASE WHEN status = 'closed' THEN 'published' ELSE status END,
        ticketing_provider = 'snappystub', snappystub_url = v_e->>'url', snappystub_synced_at = now()
      WHERE id = v_event;
    END IF;
    v_sort := 0; v_tiers := '{}';
    FOR v_t IN SELECT * FROM jsonb_array_elements(COALESCE(v_e->'ticket_types', '[]'::jsonb)) LOOP
      v_avail := GREATEST((v_t->>'available')::integer, 0);
      v_tiers := v_tiers || (v_t->>'id')::uuid;
      INSERT INTO public.ticket_types (event_id, name, price_cents, currency, quantity, sold, sort_order, snappystub_ticket_type_id, is_demo, seed_batch)
      VALUES (v_event, v_t->>'name', (v_t->>'price_minor')::integer, v_t->>'currency', GREATEST(v_avail, 1), GREATEST(v_avail, 1) - v_avail, v_sort, (v_t->>'id')::uuid, false, 'snappystub')
      ON CONFLICT (snappystub_ticket_type_id) DO UPDATE SET name = EXCLUDED.name, price_cents = EXCLUDED.price_cents, currency = EXCLUDED.currency,
        sort_order = EXCLUDED.sort_order, sales_end_at = NULL,
        quantity = GREATEST(ticket_types.quantity, v_avail, 1), sold = GREATEST(ticket_types.quantity, v_avail, 1) - v_avail;
      v_sort := v_sort + 1;
    END LOOP;
    UPDATE public.ticket_types SET sales_end_at = now()
    WHERE event_id = v_event AND snappystub_ticket_type_id IS NOT NULL AND sales_end_at IS NULL AND NOT (snappystub_ticket_type_id = ANY (v_tiers));
    UPDATE public.events SET capacity = GREATEST((SELECT COALESCE(sum(quantity), 0) FROM public.ticket_types WHERE event_id = v_event), 1) WHERE id = v_event;
    v_count := v_count + 1;
  END LOOP;
  UPDATE public.events SET status = 'closed'
  WHERE ticketing_provider = 'snappystub' AND status = 'published' AND ends_at >= now() AND NOT (snappystub_slug = ANY (v_slugs));
  UPDATE public.snappystub_settings SET last_synced_at = now(), last_sync_count = v_count, last_sync_error = NULL;
  RETURN v_count;
END $$;
REVOKE EXECUTE ON FUNCTION public.snappystub_sync_events(jsonb, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.snappystub_sync_events(jsonb, text) TO service_role;

-- The built-in checkout must never sell tickets for an event sold through SnappyStub.
CREATE FUNCTION public.block_builtin_orders_for_snappystub() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.events WHERE id = NEW.event_id AND ticketing_provider = 'snappystub') THEN
    RAISE EXCEPTION 'Tickets for this event are sold through SnappyStub';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER orders_block_snappystub BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.block_builtin_orders_for_snappystub();