CREATE TABLE public.media_event_archives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  event_date date,
  venue text,
  address text,
  city text,
  province text,
  description text,
  source_media_id uuid REFERENCES public.media_assets(id) ON DELETE SET NULL,
  is_published boolean NOT NULL DEFAULT false,
  is_demo boolean NOT NULL DEFAULT false,
  seed_batch text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.media_event_archives TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_event_archives TO authenticated;
GRANT ALL ON public.media_event_archives TO service_role;
ALTER TABLE public.media_event_archives ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can view published event archives" ON public.media_event_archives FOR SELECT TO anon USING (is_published);
CREATE POLICY "Users can view published archives and admins view all" ON public.media_event_archives FOR SELECT TO authenticated USING (is_published OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can add event archives" ON public.media_event_archives FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can edit event archives" ON public.media_event_archives FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can remove event archives" ON public.media_event_archives FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

ALTER TABLE public.media_assets ADD COLUMN archive_event_id uuid REFERENCES public.media_event_archives(id) ON DELETE SET NULL;
ALTER TABLE public.media_collections ADD COLUMN archive_event_id uuid REFERENCES public.media_event_archives(id) ON DELETE SET NULL;
CREATE INDEX media_assets_archive_event_idx ON public.media_assets (archive_event_id) WHERE archive_event_id IS NOT NULL;
CREATE INDEX media_collections_archive_event_idx ON public.media_collections (archive_event_id) WHERE archive_event_id IS NOT NULL;
CREATE INDEX media_event_archives_source_media_idx ON public.media_event_archives (source_media_id) WHERE source_media_id IS NOT NULL;

INSERT INTO public.media_event_archives (slug,title,event_date,venue,address,city,province,description,source_media_id,is_published,is_demo,seed_batch)
SELECT 'thanksgiving-worship-night-2024','Thanksgiving Worship Night','2024-10-11','1 Bd du Casino','1 Bd du Casino, Gatineau, QC','Gatineau','QC','Recovered O2 promotional videos identify this Ottawa–Gatineau worship event on October 11, 2024 at 1 Bd du Casino, Gatineau, QC. No start time has been added because none was verified. This is a historical archive with no ticket sales.',m.id,true,false,'o2-legacy-2026-12-05'
FROM public.media_assets m WHERE m.checksum_sha256='93c8a5bb2d0525ac2dc524e549c7107aa0c505f383c8adb5c896720faf69fadd'
ON CONFLICT (slug) DO NOTHING;

UPDATE public.media_assets SET archive_event_id=(SELECT id FROM public.media_event_archives WHERE slug='thanksgiving-worship-night-2024'),description='Original O2 promotional video for Thanksgiving Worship Night on October 11, 2024 in Ottawa–Gatineau. Captions were not supplied.',updated_at=now()
WHERE checksum_sha256 IN ('b19fb125e1695bd8b45c81cf67f03c21aa1207a21a80ca6874a2bbed9b2eadb6','93c8a5bb2d0525ac2dc524e549c7107aa0c505f383c8adb5c896720faf69fadd');

INSERT INTO public.media_collections (slug,title,description,collection_type,archive_event_id,is_published,is_featured,is_demo,seed_batch)
SELECT 'thanksgiving-worship-night-2024','Thanksgiving Worship Night 2024','Two original promotional videos for the October 11, 2024 Ottawa–Gatineau event at 1 Bd du Casino, Gatineau, QC. No tickets are offered for this historical archive.','event',a.id,true,true,false,'o2-legacy-2026-12-05'
FROM public.media_event_archives a WHERE a.slug='thanksgiving-worship-night-2024'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.media_collection_items (collection_id,media_id,sort_order)
SELECT c.id,m.id,v.sort_order FROM (VALUES
('b19fb125e1695bd8b45c81cf67f03c21aa1207a21a80ca6874a2bbed9b2eadb6',1),
('93c8a5bb2d0525ac2dc524e549c7107aa0c505f383c8adb5c896720faf69fadd',2)
) AS v(checksum,sort_order)
JOIN public.media_assets m ON m.checksum_sha256=v.checksum
CROSS JOIN public.media_collections c WHERE c.slug='thanksgiving-worship-night-2024'
ON CONFLICT (collection_id,media_id) DO NOTHING;