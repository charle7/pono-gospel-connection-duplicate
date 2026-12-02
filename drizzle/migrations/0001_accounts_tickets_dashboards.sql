
CREATE TYPE public.app_role AS ENUM ('admin','organizer','user');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.organizer_members (
  user_id uuid NOT NULL,
  organizer_id uuid NOT NULL REFERENCES public.organizers(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, organizer_id)
);
CREATE INDEX organizer_members_org_idx ON public.organizer_members(organizer_id);
GRANT SELECT, INSERT, DELETE ON public.organizer_members TO authenticated;
GRANT ALL ON public.organizer_members TO service_role;
ALTER TABLE public.organizer_members ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.my_organizer_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT organizer_id FROM public.organizer_members WHERE user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.my_organizer_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_organizer_ids() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.my_event_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.events WHERE public.has_role(auth.uid(),'admin')
     OR organizer_id IN (SELECT organizer_id FROM public.organizer_members WHERE user_id = auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.my_event_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_event_ids() TO authenticated, service_role;

CREATE TABLE public.discount_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  percent_off integer NOT NULL CHECK (percent_off BETWEEN 1 AND 100),
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE,
  max_uses integer,
  uses integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  is_demo boolean NOT NULL DEFAULT false,
  seed_batch text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX discount_codes_event_idx ON public.discount_codes(event_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.discount_codes TO authenticated;
GRANT ALL ON public.discount_codes TO service_role;
ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  event_id uuid NOT NULL REFERENCES public.events(id),
  buyer_name text NOT NULL,
  buyer_email text NOT NULL,
  subtotal_cents integer NOT NULL DEFAULT 0,
  discount_cents integer NOT NULL DEFAULT 0,
  total_cents integer NOT NULL DEFAULT 0,
  discount_code_id uuid REFERENCES public.discount_codes(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'paid',
  payment_mode text NOT NULL DEFAULT 'test',
  refund_reason text NOT NULL DEFAULT '',
  is_demo boolean NOT NULL DEFAULT false,
  seed_batch text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_idx ON public.orders(user_id, created_at DESC);
CREATE INDEX orders_event_idx ON public.orders(event_id);
CREATE INDEX orders_code_idx ON public.orders(discount_code_id);
GRANT SELECT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id),
  ticket_type_id uuid NOT NULL REFERENCES public.ticket_types(id),
  user_id uuid,
  code text NOT NULL UNIQUE DEFAULT upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  attendee_name text NOT NULL DEFAULT '',
  price_cents integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'valid',
  checked_in_at timestamptz,
  checked_in_by uuid,
  is_demo boolean NOT NULL DEFAULT false,
  seed_batch text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tickets_user_idx ON public.tickets(user_id, created_at DESC);
CREATE INDEX tickets_order_idx ON public.tickets(order_id);
CREATE INDEX tickets_event_idx ON public.tickets(event_id);
CREATE INDEX tickets_type_idx ON public.tickets(ticket_type_id);
GRANT SELECT ON public.tickets TO authenticated;
GRANT ALL ON public.tickets TO service_role;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.waitlist_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  name text NOT NULL DEFAULT '',
  email text NOT NULL,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 10),
  is_demo boolean NOT NULL DEFAULT false,
  seed_batch text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);
CREATE INDEX waitlist_user_idx ON public.waitlist_entries(user_id);
GRANT SELECT, INSERT, DELETE ON public.waitlist_entries TO authenticated;
GRANT ALL ON public.waitlist_entries TO service_role;
ALTER TABLE public.waitlist_entries ENABLE ROW LEVEL SECURITY;

-- Policies: accounts
CREATE POLICY "Own or admin reads profile" ON public.profiles FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Own or admin reads roles" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin grants roles" ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin removes roles" ON public.user_roles FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Own or admin reads memberships" ON public.organizer_members FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin adds members" ON public.organizer_members FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin removes members" ON public.organizer_members FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()),'admin')));

-- Policies: commerce
CREATE POLICY "Admin manages codes select" ON public.discount_codes FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin manages codes insert" ON public.discount_codes FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin manages codes update" ON public.discount_codes FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin'))) WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin manages codes delete" ON public.discount_codes FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Buyer or event staff reads orders" ON public.orders FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR event_id IN (select public.my_event_ids()));
CREATE POLICY "Holder or event staff reads tickets" ON public.tickets FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR event_id IN (select public.my_event_ids()));
CREATE POLICY "Own or staff reads waitlist" ON public.waitlist_entries FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR event_id IN (select public.my_event_ids()));
CREATE POLICY "Join waitlist" ON public.waitlist_entries FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND is_demo = false);
CREATE POLICY "Leave waitlist" ON public.waitlist_entries FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- Content management: admins everywhere, organizers on their own events
GRANT INSERT, UPDATE, DELETE ON public.events, public.ticket_types, public.artists, public.videos, public.hero_slides, public.sponsors, public.organizers, public.event_artists TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.event_submissions, public.contact_messages, public.newsletter_subscribers TO authenticated;

CREATE POLICY "Staff updates events" ON public.events FOR UPDATE TO authenticated
  USING (id IN (select public.my_event_ids())) WITH CHECK (id IN (select public.my_event_ids()));
CREATE POLICY "Admin inserts events" ON public.events FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')) OR organizer_id IN (select public.my_organizer_ids()));
CREATE POLICY "Admin deletes events" ON public.events FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Staff reads draft events" ON public.events FOR SELECT TO authenticated USING (id IN (select public.my_event_ids()));
CREATE POLICY "Staff updates ticket types" ON public.ticket_types FOR UPDATE TO authenticated
  USING (event_id IN (select public.my_event_ids())) WITH CHECK (event_id IN (select public.my_event_ids()));
CREATE POLICY "Staff adds ticket types" ON public.ticket_types FOR INSERT TO authenticated WITH CHECK (event_id IN (select public.my_event_ids()));
CREATE POLICY "Admin deletes ticket types" ON public.ticket_types FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['artists','videos','hero_slides','sponsors','organizers','event_artists'] LOOP
    EXECUTE format('CREATE POLICY "Admin inserts %1$s" ON public.%1$I FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),''admin'')))', t);
    EXECUTE format('CREATE POLICY "Admin updates %1$s" ON public.%1$I FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),''admin''))) WITH CHECK ((select public.has_role((select auth.uid()),''admin'')))', t);
    EXECUTE format('CREATE POLICY "Admin deletes %1$s" ON public.%1$I FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),''admin'')))', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['event_submissions','contact_messages','newsletter_subscribers'] LOOP
    EXECUTE format('CREATE POLICY "Admin reads %1$s" ON public.%1$I FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),''admin'')))', t);
    EXECUTE format('CREATE POLICY "Admin updates %1$s" ON public.%1$I FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),''admin''))) WITH CHECK ((select public.has_role((select auth.uid()),''admin'')))', t);
    EXECUTE format('CREATE POLICY "Admin deletes %1$s" ON public.%1$I FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),''admin'')))', t);
  END LOOP;
END $$;
-- admins also read inactive organizers/sponsors/slides/unpublished videos
CREATE POLICY "Admin reads all organizers" ON public.organizers FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin reads all sponsors" ON public.sponsors FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin reads all slides" ON public.hero_slides FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin reads all videos" ON public.videos FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));

-- Signup creates a profile
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''), coalesce(NEW.email,''))
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- First signed-in person may claim admin while none exists
CREATE OR REPLACE FUNCTION public.claim_first_admin()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  PERFORM pg_advisory_xact_lock(4242);
  IF EXISTS (SELECT 1 FROM user_roles WHERE role = 'admin') THEN RETURN false; END IF;
  INSERT INTO user_roles (user_id, role) VALUES (auth.uid(), 'admin');
  RETURN true;
END $$;
CREATE OR REPLACE FUNCTION public.admin_exists()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM user_roles WHERE role='admin') $$;

-- Discount check
CREATE OR REPLACE FUNCTION public.check_discount(p_code text, p_event uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT percent_off FROM discount_codes
  WHERE code = upper(trim(p_code)) AND active AND (event_id IS NULL OR event_id = p_event)
    AND (expires_at IS NULL OR expires_at > now()) AND (max_uses IS NULL OR uses < max_uses)
$$;

-- Checkout: atomically reserves tickets and issues e-tickets
CREATE OR REPLACE FUNCTION public.place_order(p_event uuid, p_items jsonb, p_code text, p_name text, p_email text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ev events%ROWTYPE; tt ticket_types%ROWTYPE; it jsonb; q int; total_qty int := 0;
  sub int := 0; pct int; disc_id uuid; disc int := 0; oid uuid; i int;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to buy tickets'; END IF;
  IF length(trim(coalesce(p_name,''))) < 1 OR length(p_name) > 120 THEN RAISE EXCEPTION 'Enter your name'; END IF;
  IF p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(p_email) > 320 THEN RAISE EXCEPTION 'Enter a valid email'; END IF;
  SELECT * INTO ev FROM events WHERE id = p_event;
  IF NOT FOUND OR ev.status NOT IN ('published','waitlist') OR ev.ends_at < now() THEN RAISE EXCEPTION 'This event is not on sale'; END IF;
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    q := (it->>'qty')::int;
    IF q IS NULL OR q < 0 OR q > 10 THEN RAISE EXCEPTION 'Up to 10 tickets per type'; END IF;
    CONTINUE WHEN q = 0;
    SELECT * INTO tt FROM ticket_types WHERE id = (it->>'ticket_type_id')::uuid AND event_id = p_event FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Unknown ticket type'; END IF;
    IF tt.sales_end_at IS NOT NULL AND tt.sales_end_at < now() THEN RAISE EXCEPTION '% sales have ended', tt.name; END IF;
    IF tt.sold + q > tt.quantity THEN RAISE EXCEPTION 'Only % % tickets left', greatest(tt.quantity - tt.sold, 0), tt.name; END IF;
    sub := sub + tt.price_cents * q; total_qty := total_qty + q;
  END LOOP;
  IF total_qty = 0 THEN RAISE EXCEPTION 'Choose at least one ticket'; END IF;
  IF coalesce(trim(p_code),'') <> '' THEN
    SELECT id, percent_off INTO disc_id, pct FROM discount_codes
     WHERE code = upper(trim(p_code)) AND active AND (event_id IS NULL OR event_id = p_event)
       AND (expires_at IS NULL OR expires_at > now()) AND (max_uses IS NULL OR uses < max_uses) FOR UPDATE;
    IF disc_id IS NULL THEN RAISE EXCEPTION 'That discount code is not valid'; END IF;
    disc := round(sub * pct / 100.0);
    UPDATE discount_codes SET uses = uses + 1 WHERE id = disc_id;
  END IF;
  INSERT INTO orders (user_id, event_id, buyer_name, buyer_email, subtotal_cents, discount_cents, total_cents, discount_code_id)
  VALUES (auth.uid(), p_event, trim(p_name), lower(trim(p_email)), sub, disc, sub - disc, disc_id) RETURNING id INTO oid;
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    q := (it->>'qty')::int; CONTINUE WHEN q = 0;
    SELECT * INTO tt FROM ticket_types WHERE id = (it->>'ticket_type_id')::uuid;
    UPDATE ticket_types SET sold = sold + q WHERE id = tt.id;
    FOR i IN 1..q LOOP
      INSERT INTO tickets (order_id, event_id, ticket_type_id, user_id, attendee_name, price_cents)
      VALUES (oid, p_event, tt.id, auth.uid(), trim(p_name), round(tt.price_cents * (1 - coalesce(pct,0)/100.0)));
    END LOOP;
  END LOOP;
  DELETE FROM waitlist_entries WHERE event_id = p_event AND user_id = auth.uid();
  RETURN oid;
END $$;

CREATE OR REPLACE FUNCTION public.request_refund(p_order uuid, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE orders o SET status = 'refund_requested', refund_reason = left(coalesce(p_reason,''), 1000)
   FROM events e WHERE o.id = p_order AND e.id = o.event_id AND o.user_id = auth.uid() AND o.status = 'paid' AND e.starts_at > now();
  IF NOT FOUND THEN RAISE EXCEPTION 'This order cannot be refunded'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.resolve_refund(p_order uuid, p_approve boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o orders%ROWTYPE;
BEGIN
  SELECT * INTO o FROM orders WHERE id = p_order FOR UPDATE;
  IF NOT FOUND OR o.event_id NOT IN (SELECT public.my_event_ids()) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF o.status NOT IN ('paid','refund_requested') THEN RAISE EXCEPTION 'Order already closed'; END IF;
  IF NOT p_approve THEN UPDATE orders SET status = 'paid' WHERE id = p_order; RETURN; END IF;
  UPDATE ticket_types tt SET sold = greatest(tt.sold - c.n, 0)
    FROM (SELECT ticket_type_id, count(*)::int n FROM tickets WHERE order_id = p_order AND status = 'valid' GROUP BY 1) c
   WHERE tt.id = c.ticket_type_id;
  UPDATE tickets SET status = 'refunded' WHERE order_id = p_order;
  UPDATE orders SET status = 'refunded' WHERE id = p_order;
END $$;

CREATE OR REPLACE FUNCTION public.check_in_ticket(p_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t tickets%ROWTYPE; ev text; tn text;
BEGIN
  SELECT * INTO t FROM tickets WHERE code = upper(trim(p_code)) FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('result','not_found'); END IF;
  IF t.event_id NOT IN (SELECT public.my_event_ids()) THEN RETURN jsonb_build_object('result','not_allowed'); END IF;
  SELECT title INTO ev FROM events WHERE id = t.event_id;
  SELECT name INTO tn FROM ticket_types WHERE id = t.ticket_type_id;
  IF t.status <> 'valid' THEN RETURN jsonb_build_object('result','refunded','event',ev,'ticket_type',tn,'attendee',t.attendee_name); END IF;
  IF t.checked_in_at IS NOT NULL THEN
    RETURN jsonb_build_object('result','already','event',ev,'ticket_type',tn,'attendee',t.attendee_name,'checked_in_at',t.checked_in_at);
  END IF;
  UPDATE tickets SET checked_in_at = now(), checked_in_by = auth.uid() WHERE id = t.id;
  RETURN jsonb_build_object('result','ok','event',ev,'ticket_type',tn,'attendee',t.attendee_name);
END $$;

-- Synthetic sales data (admin only)
CREATE OR REPLACE FUNCTION public.admin_remove_synthetic()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  UPDATE ticket_types tt SET sold = greatest(tt.sold - c.n, 0)
    FROM (SELECT ticket_type_id, count(*)::int n FROM tickets WHERE seed_batch = 'synthetic' AND status = 'valid' GROUP BY 1) c
   WHERE tt.id = c.ticket_type_id;
  DELETE FROM orders WHERE seed_batch = 'synthetic';
  GET DIAGNOSTICS n = ROW_COUNT;
  DELETE FROM waitlist_entries WHERE seed_batch = 'synthetic';
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.admin_generate_synthetic(p_count integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  firsts text[] := ARRAY['Grace','Daniel','Esther','Samuel','Ruth','David','Joy','Michael','Faith','Joshua','Naomi','Caleb','Hope','Isaac','Mercy','Elijah','Abigail','Nathan','Deborah','Timothy'];
  lasts text[] := ARRAY['Okafor','Mensah','Thompson','Adeyemi','Clarke','Boateng','Williams','Nwosu','Joseph','Campbell','Asante','Brown','Eze','Pierre','Grant'];
  n int := 0; tt ticket_types%ROWTYPE; q int; nm text; oid uuid; i int; st text;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  FOR k IN 1..least(greatest(p_count,1),500) LOOP
    SELECT t.* INTO tt FROM ticket_types t JOIN events e ON e.id = t.event_id
     WHERE e.status IN ('published','waitlist') AND t.sold < t.quantity ORDER BY random() LIMIT 1;
    EXIT WHEN NOT FOUND;
    q := least(1 + floor(random()*3)::int, tt.quantity - tt.sold);
    nm := firsts[1 + floor(random()*array_length(firsts,1))::int] || ' ' || lasts[1 + floor(random()*array_length(lasts,1))::int];
    st := CASE WHEN random() < 0.05 THEN 'refund_requested' ELSE 'paid' END;
    INSERT INTO orders (event_id, buyer_name, buyer_email, subtotal_cents, total_cents, status, is_demo, seed_batch, created_at)
    VALUES (tt.event_id, nm, lower(replace(nm,' ','.')) || k || '@example.com', tt.price_cents*q, tt.price_cents*q, st, true, 'synthetic', now() - (random()*60 || ' days')::interval)
    RETURNING id INTO oid;
    FOR i IN 1..q LOOP
      INSERT INTO tickets (order_id, event_id, ticket_type_id, attendee_name, price_cents, is_demo, seed_batch)
      VALUES (oid, tt.event_id, tt.id, nm, tt.price_cents, true, 'synthetic');
    END LOOP;
    UPDATE ticket_types SET sold = sold + q WHERE id = tt.id;
    n := n + 1;
  END LOOP;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.admin_remove_demo_content()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  PERFORM public.admin_remove_synthetic();
  DELETE FROM orders WHERE event_id IN (SELECT id FROM events WHERE is_demo);
  DELETE FROM tickets WHERE event_id IN (SELECT id FROM events WHERE is_demo);
  DELETE FROM discount_codes WHERE is_demo;
  DELETE FROM hero_slides WHERE is_demo OR event_id IN (SELECT id FROM events WHERE is_demo);
  DELETE FROM event_artists WHERE event_id IN (SELECT id FROM events WHERE is_demo) OR artist_id IN (SELECT id FROM artists WHERE is_demo);
  DELETE FROM ticket_types WHERE event_id IN (SELECT id FROM events WHERE is_demo);
  DELETE FROM events WHERE is_demo;
  DELETE FROM videos WHERE is_demo;
  DELETE FROM artists WHERE is_demo;
  DELETE FROM organizers WHERE is_demo AND id NOT IN (SELECT organizer_id FROM events WHERE organizer_id IS NOT NULL);
  DELETE FROM sponsors WHERE is_demo;
END $$;

DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['claim_first_admin()','admin_exists()','check_discount(text,uuid)','place_order(uuid,jsonb,text,text,text)','request_refund(uuid,text)','resolve_refund(uuid,boolean)','check_in_ticket(text)','admin_remove_synthetic()','admin_generate_synthetic(integer)','admin_remove_demo_content()'] LOOP
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.' || f || ' FROM public, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.' || f || ' TO authenticated, service_role';
  END LOOP;
END $$;

INSERT INTO public.discount_codes (code, percent_off, max_uses, is_demo, seed_batch) VALUES
 ('WORSHIP10', 10, 500, true, 'demo-v1'), ('FAMILY20', 20, 200, true, 'demo-v1');
