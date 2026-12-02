CREATE TABLE public.organizers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL, name text NOT NULL, description text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '', email text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'active',
  is_demo boolean NOT NULL DEFAULT false, seed_batch text, created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.artists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL, name text NOT NULL, genre text NOT NULL, city text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '', photo_url text, cover_url text, booking_available boolean NOT NULL DEFAULT true,
  featured boolean NOT NULL DEFAULT false, sort_order int NOT NULL DEFAULT 0,
  is_demo boolean NOT NULL DEFAULT false, seed_batch text, created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL, title text NOT NULL, tagline text NOT NULL DEFAULT '', description text NOT NULL DEFAULT '',
  category text NOT NULL, city text NOT NULL, province text NOT NULL, venue text NOT NULL, address text NOT NULL DEFAULT '',
  starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL,
  poster_url text, banner_url text, organizer_id uuid REFERENCES public.organizers(id) ON DELETE SET NULL,
  capacity int NOT NULL DEFAULT 500, status text NOT NULL DEFAULT 'published', featured boolean NOT NULL DEFAULT false,
  age_restriction text NOT NULL DEFAULT 'All ages', accessibility text NOT NULL DEFAULT '', refund_policy text NOT NULL DEFAULT '',
  schedule jsonb NOT NULL DEFAULT '[]', faqs jsonb NOT NULL DEFAULT '[]', video_url text, popularity int NOT NULL DEFAULT 0,
  is_demo boolean NOT NULL DEFAULT false, seed_batch text, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX events_starts_at_idx ON public.events (starts_at);
CREATE INDEX events_organizer_idx ON public.events (organizer_id);

CREATE TABLE public.ticket_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL, description text NOT NULL DEFAULT '', price_cents int NOT NULL DEFAULT 0,
  quantity int NOT NULL, sold int NOT NULL DEFAULT 0, sales_end_at timestamptz, sort_order int NOT NULL DEFAULT 0,
  is_demo boolean NOT NULL DEFAULT false, seed_batch text);
CREATE INDEX ticket_types_event_idx ON public.ticket_types (event_id);

CREATE TABLE public.event_artists (
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  artist_id uuid NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, artist_id));
CREATE INDEX event_artists_artist_idx ON public.event_artists (artist_id);

CREATE TABLE public.videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL, description text NOT NULL DEFAULT '', category text NOT NULL, duration text NOT NULL DEFAULT '',
  thumbnail_url text, video_url text, artist_id uuid REFERENCES public.artists(id) ON DELETE SET NULL,
  featured boolean NOT NULL DEFAULT false, published boolean NOT NULL DEFAULT true, sort_order int NOT NULL DEFAULT 0,
  is_demo boolean NOT NULL DEFAULT false, seed_batch text, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX videos_artist_idx ON public.videos (artist_id);

CREATE TABLE public.sponsors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL, industry text NOT NULL, tagline text NOT NULL DEFAULT '', website text,
  tier text NOT NULL DEFAULT 'partner', active boolean NOT NULL DEFAULT true, sort_order int NOT NULL DEFAULT 0,
  is_demo boolean NOT NULL DEFAULT false, seed_batch text);

CREATE TABLE public.hero_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE,
  image_url text NOT NULL, video_url text, sort_order int NOT NULL DEFAULT 0, active boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT false, seed_batch text);
CREATE INDEX hero_slides_event_idx ON public.hero_slides (event_id);

CREATE TABLE public.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL, city text, interests text[] NOT NULL DEFAULT '{}',
  consent boolean NOT NULL DEFAULT false, is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.event_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), payload jsonb NOT NULL, status text NOT NULL DEFAULT 'pending',
  is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), kind text NOT NULL DEFAULT 'contact', name text NOT NULL, email text NOT NULL,
  subject text NOT NULL DEFAULT '', message text NOT NULL, is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());

GRANT SELECT ON public.organizers, public.artists, public.events, public.ticket_types, public.event_artists, public.videos, public.sponsors, public.hero_slides TO anon, authenticated;
GRANT INSERT ON public.newsletter_subscribers, public.event_submissions, public.contact_messages TO anon, authenticated;
GRANT ALL ON public.organizers, public.artists, public.events, public.ticket_types, public.event_artists, public.videos, public.sponsors, public.hero_slides, public.newsletter_subscribers, public.event_submissions, public.contact_messages TO service_role;

ALTER TABLE public.organizers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public reads organizers" ON public.organizers FOR SELECT TO anon, authenticated USING (status <> 'inactive');
CREATE POLICY "Public reads artists" ON public.artists FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public reads events" ON public.events FOR SELECT TO anon, authenticated USING (status <> 'draft');
CREATE POLICY "Public reads ticket types" ON public.ticket_types FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public reads lineups" ON public.event_artists FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public reads videos" ON public.videos FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY "Public reads sponsors" ON public.sponsors FOR SELECT TO anon, authenticated USING (active);
CREATE POLICY "Public reads slides" ON public.hero_slides FOR SELECT TO anon, authenticated USING (active);
CREATE POLICY "Anyone subscribes" ON public.newsletter_subscribers FOR INSERT TO anon, authenticated WITH CHECK (is_demo = false AND length(email) BETWEEN 3 AND 320);
CREATE POLICY "Anyone submits events" ON public.event_submissions FOR INSERT TO anon, authenticated WITH CHECK (is_demo = false AND status = 'pending');
CREATE POLICY "Anyone sends messages" ON public.contact_messages FOR INSERT TO anon, authenticated WITH CHECK (is_demo = false AND length(message) BETWEEN 1 AND 5000);