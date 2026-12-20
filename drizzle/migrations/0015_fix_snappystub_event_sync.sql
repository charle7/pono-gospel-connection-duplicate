CREATE OR REPLACE FUNCTION public.snappystub_sync_events(p_events jsonb, p_origin text) RETURNS integer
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
    -- An event already listed here under the same address is linked to its SnappyStub event instead of being duplicated.
    IF v_event IS NULL THEN SELECT id INTO v_event FROM public.events WHERE slug = v_slug AND snappystub_slug IS NULL; END IF;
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
        ticketing_provider = 'snappystub', snappystub_slug = v_slug, snappystub_url = v_e->>'url', snappystub_synced_at = now()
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
    UPDATE public.events SET capacity = GREATEST((SELECT COALESCE(sum(quantity), 0) FROM public.ticket_types WHERE event_id = v_event AND snappystub_ticket_type_id IS NOT NULL), 1) WHERE id = v_event;
    v_count := v_count + 1;
  END LOOP;
  UPDATE public.events SET status = 'closed'
  WHERE ticketing_provider = 'snappystub' AND status = 'published' AND ends_at >= now() AND NOT (snappystub_slug = ANY (v_slugs));
  UPDATE public.snappystub_settings SET last_synced_at = now(), last_sync_count = v_count, last_sync_error = NULL WHERE id = true;
  RETURN v_count;
END $$;