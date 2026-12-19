CREATE OR REPLACE FUNCTION public.admin_generate_synthetic(p_count integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  firsts text[] := ARRAY['Grace','Daniel','Esther','Samuel','Ruth','David','Joy','Michael','Faith','Joshua','Naomi','Caleb','Hope','Isaac','Mercy','Elijah','Abigail','Nathan','Deborah','Timothy'];
  lasts text[] := ARRAY['Okafor','Mensah','Thompson','Adeyemi','Clarke','Boateng','Williams','Nwosu','Joseph','Campbell','Asante','Brown','Eze','Pierre','Grant'];
  n int := 0; tt ticket_types%ROWTYPE; q int; nm text; oid uuid; i int; st text;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  FOR k IN 1..least(greatest(p_count,1),500) LOOP
    SELECT t.* INTO tt FROM ticket_types t JOIN events e ON e.id = t.event_id
     WHERE e.status IN ('published','waitlist') AND e.ticketing_provider = 'builtin' AND t.sold < t.quantity ORDER BY random() LIMIT 1;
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
END $function$;