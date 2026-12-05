CREATE TABLE public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  original_filename text NOT NULL,
  source_path text NOT NULL,
  source_url text,
  source_origin text NOT NULL DEFAULT 'manual',
  title text NOT NULL,
  description text,
  alt_text text NOT NULL DEFAULT '',
  media_type text NOT NULL CHECK (media_type IN ('image','video','external_video','audio','document')),
  mime_type text NOT NULL,
  storage_url text,
  thumbnail_url text,
  storage_bucket text,
  storage_path text,
  original_bytes bigint NOT NULL CHECK (original_bytes >= 0),
  optimized_bytes bigint CHECK (optimized_bytes >= 0),
  width integer CHECK (width > 0),
  height integer CHECK (height > 0),
  duration_seconds numeric(10,3) CHECK (duration_seconds >= 0),
  checksum_sha256 text NOT NULL UNIQUE CHECK (checksum_sha256 ~ '^[0-9a-f]{64}$'),
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  artist_id uuid REFERENCES public.artists(id) ON DELETE SET NULL,
  category text NOT NULL DEFAULT 'archive',
  tags text[] NOT NULL DEFAULT '{}',
  rights_status text NOT NULL DEFAULT 'unresolved' CHECK (rights_status IN ('approved','unresolved','restricted','third_party')),
  publication_status text NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft','published','archived')),
  is_featured boolean NOT NULL DEFAULT false,
  is_demo boolean NOT NULL DEFAULT false,
  seed_batch text,
  imported_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.media_assets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_assets TO authenticated;
GRANT ALL ON public.media_assets TO service_role;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can view approved published media" ON public.media_assets FOR SELECT TO anon USING (publication_status = 'published' AND rights_status = 'approved');
CREATE POLICY "Users can view published media and admins view all" ON public.media_assets FOR SELECT TO authenticated USING ((publication_status = 'published' AND rights_status = 'approved') OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can add media" ON public.media_assets FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can edit media" ON public.media_assets FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can remove media" ON public.media_assets FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE TABLE public.media_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  collection_type text NOT NULL DEFAULT 'archive' CHECK (collection_type IN ('event','artist','concert','campaign','archive')),
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  artist_id uuid REFERENCES public.artists(id) ON DELETE SET NULL,
  is_published boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  is_demo boolean NOT NULL DEFAULT false,
  seed_batch text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.media_collections TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_collections TO authenticated;
GRANT ALL ON public.media_collections TO service_role;
ALTER TABLE public.media_collections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can view published collections" ON public.media_collections FOR SELECT TO anon USING (is_published);
CREATE POLICY "Users can view published collections and admins view all" ON public.media_collections FOR SELECT TO authenticated USING (is_published OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can add collections" ON public.media_collections FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can edit collections" ON public.media_collections FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can remove collections" ON public.media_collections FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE TABLE public.media_collection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES public.media_collections(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES public.media_assets(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  UNIQUE (collection_id, media_id)
);
GRANT SELECT ON public.media_collection_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_collection_items TO authenticated;
GRANT ALL ON public.media_collection_items TO service_role;
ALTER TABLE public.media_collection_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can view published collection items" ON public.media_collection_items FOR SELECT TO anon USING (EXISTS (SELECT 1 FROM public.media_collections c WHERE c.id = collection_id AND c.is_published) AND EXISTS (SELECT 1 FROM public.media_assets m WHERE m.id = media_id AND m.publication_status = 'published' AND m.rights_status = 'approved'));
CREATE POLICY "Users can view published items and admins view all" ON public.media_collection_items FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (EXISTS (SELECT 1 FROM public.media_collections c WHERE c.id = collection_id AND c.is_published) AND EXISTS (SELECT 1 FROM public.media_assets m WHERE m.id = media_id AND m.publication_status = 'published' AND m.rights_status = 'approved')));
CREATE POLICY "Admins can add collection items" ON public.media_collection_items FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can edit collection items" ON public.media_collection_items FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can remove collection items" ON public.media_collection_items FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE TABLE public.media_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_asset_key text NOT NULL UNIQUE,
  media_id uuid REFERENCES public.media_assets(id) ON DELETE SET NULL,
  migration_status text NOT NULL CHECK (migration_status IN ('discovered','imported','duplicate','failed','needs_permission')),
  duplicate_of uuid REFERENCES public.media_assets(id) ON DELETE SET NULL,
  processing_error text,
  attempt_count integer NOT NULL DEFAULT 1 CHECK (attempt_count > 0),
  destination_url text,
  details jsonb NOT NULL DEFAULT '{}',
  last_attempt_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_imports TO authenticated;
GRANT ALL ON public.media_imports TO service_role;
ALTER TABLE public.media_imports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can review imports" ON public.media_imports FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can add imports" ON public.media_imports FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can edit imports" ON public.media_imports FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins can remove imports" ON public.media_imports FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE INDEX media_assets_public_gallery_idx ON public.media_assets (publication_status, rights_status, is_featured, imported_at DESC);
CREATE INDEX media_assets_event_idx ON public.media_assets (event_id) WHERE event_id IS NOT NULL;
CREATE INDEX media_assets_artist_idx ON public.media_assets (artist_id) WHERE artist_id IS NOT NULL;
CREATE INDEX media_assets_category_idx ON public.media_assets (category);
CREATE INDEX media_assets_tags_idx ON public.media_assets USING gin (tags);
CREATE INDEX media_collection_items_media_idx ON public.media_collection_items (media_id);
CREATE INDEX media_collection_items_collection_idx ON public.media_collection_items (collection_id, sort_order);
CREATE INDEX media_imports_media_idx ON public.media_imports (media_id);

CREATE POLICY "Admins can manage private media files" ON storage.objects FOR ALL TO authenticated USING (bucket_id = 'media-library' AND (SELECT public.has_role((SELECT auth.uid()), 'admin'))) WITH CHECK (bucket_id = 'media-library' AND (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Visitors can read published uploaded media" ON storage.objects FOR SELECT TO anon USING (bucket_id = 'media-library' AND name LIKE 'uploads/%' AND EXISTS (SELECT 1 FROM public.media_assets m WHERE m.storage_bucket = 'media-library' AND m.storage_path = name AND m.publication_status = 'published' AND m.rights_status = 'approved'));

INSERT INTO public.media_assets (original_filename,source_path,source_url,source_origin,title,description,alt_text,media_type,mime_type,storage_url,thumbnail_url,original_bytes,optimized_bytes,width,height,duration_seconds,checksum_sha256,category,tags,rights_status,publication_status,is_featured,is_demo,seed_batch,archived_at) VALUES
('Canada Tour.jpeg','ponoEvent/event_marketing/static/images/Canada Tour.jpeg','https://github.com/oviemerlo/ponowebsite/blob/master/ponoEvent/event_marketing/static/images/Canada%20Tour.jpeg','o2_repository','Canada Tour — original poster','Original O2 Entertainment promotional poster recovered from the legacy source archive. No specific event date or venue association has been verified.','O2 Canada Tour promotional poster naming Montreal, Ottawa and Toronto.','image','image/webp','/__l5e/assets-v1/9a260293-b872-482a-afcc-4688759f6e3f/canada-tour.webp',NULL,153867,151870,1024,1280,NULL,'ad1d47b80e7f2a611b3172d2639634c5cd0f939a1b85331c10d17a1be3c1eb66','posters',ARRAY['O2 Entertainment','Canada Tour','archival poster'],'approved','published',true,false,'o2-legacy-2026-12-05',NULL),
('dena.jpeg','ponoEvent/event_marketing/static/images/dena.jpeg','https://github.com/oviemerlo/ponowebsite/blob/master/ponoEvent/event_marketing/static/images/dena.jpeg','o2_repository','Dena Mwana — promotional poster','Original O2 promotional artwork recovered from the legacy source archive. No current Pono event or artist-profile association has been verified.','O2 promotional poster for Dena Mwana in Quebec, with French ticket-sales text.','image','image/webp','/__l5e/assets-v1/83d508cb-d639-4070-b2cf-04dc4030cdb0/dena-mwana-poster.webp',NULL,167958,129406,1451,1600,NULL,'eea4955e7a2ba8b2e2d107e517ba416b988a419407445ed76b7a8a678a35be9b','posters',ARRAY['O2 Entertainment','Dena Mwana','Quebec','archival poster'],'approved','published',true,false,'o2-legacy-2026-12-05',NULL),
('backgroundeagle.jpeg','ponoEvent/event_marketing/static/images/backgroundeagle.jpeg','https://github.com/oviemerlo/ponowebsite/blob/master/ponoEvent/event_marketing/static/images/backgroundeagle.jpeg','o2_repository','Eagle — O2 brand background','Original O2 Entertainment background artwork recovered from the legacy website stylesheet.','A bald eagle in flight against a pale sky, formerly used as O2 website background artwork.','image','image/webp','/__l5e/assets-v1/34a93a47-1114-42e1-a59b-8f7e2010840f/o2-eagle-background.webp',NULL,57936,20430,1016,454,NULL,'06055fe110efd857397c59f442b49e8a898acbb0132bbbee238c581ffade101d','brand',ARRAY['O2 Entertainment','eagle','background'],'approved','published',false,false,'o2-legacy-2026-12-05',NULL),
('logo.jpeg','ponoEvent/event_marketing/static/images/logo.jpeg','https://github.com/oviemerlo/ponowebsite/blob/master/ponoEvent/event_marketing/static/images/logo.jpeg','o2_repository','O2 Entertainment — original logo','Original O2 Entertainment logo preserved as archival brand artwork; Pono branding remains unchanged.','Original red and gold O2 Oxygen Entertainment shield logo.','image','image/webp','/__l5e/assets-v1/e889e6da-1ee5-4f06-b08e-5ba43df1be14/o2-entertainment-logo.webp',NULL,95126,74116,1600,1581,NULL,'ae9c8dc16a898b5ee9c0e7856cc3a0a3a83cc0d12c57bf45e3da6487581b4b49','brand',ARRAY['O2 Entertainment','logo','archival branding'],'approved','published',false,false,'o2-legacy-2026-12-05',NULL),
('getReady.mp4','ponoEvent/event_marketing/static/images/getReady.mp4','https://github.com/oviemerlo/ponowebsite/blob/master/ponoEvent/event_marketing/static/images/getReady.mp4','o2_repository','Get Ready — promotional video','Original O2 promotional video recovered from the legacy source archive. Captions and a verified event association were not supplied.','Archival O2 Get Ready promotional concert video.','video','video/mp4','/__l5e/assets-v1/057ee9d4-c700-4a0b-b8fa-ca36e770bff7/get-ready-promotional.mp4','/__l5e/assets-v1/e5099616-1326-4fe3-b72f-36a9e8b1f36f/get-ready-poster.webp',19630237,19677339,848,480,104.420,'15885e9963be723eac2b4daf67c257ba5e9740c238db55de5079d03a93de8649','videos',ARRAY['O2 Entertainment','Get Ready','promotional video'],'approved','published',true,false,'o2-legacy-2026-12-05',NULL),
('ThanksGiving.mp4','ponoEvent/event_marketing/static/images/ThanksGiving.mp4','https://github.com/oviemerlo/ponowebsite/blob/master/ponoEvent/event_marketing/static/images/ThanksGiving.mp4','o2_repository','Thanksgiving — promotional video','Original O2 promotional video recovered from the legacy source archive. Captions and a verified event date were not supplied.','Archival O2 Thanksgiving promotional video.','video','video/mp4','/__l5e/assets-v1/73ecf0c5-1ecd-4aca-a4c0-cb54cc29a7bd/thanksgiving-promotional.mp4','/__l5e/assets-v1/eb498901-2122-4ef5-9ed0-0c0a5fe5f5e1/thanksgiving-poster.webp',8949764,8976194,480,704,50.039,'b19fb125e1695bd8b45c81cf67f03c21aa1207a21a80ca6874a2bbed9b2eadb6','videos',ARRAY['O2 Entertainment','Thanksgiving','promotional video'],'approved','published',true,false,'o2-legacy-2026-12-05',NULL),
('dulaney.mp4','ponoEvent/event_marketing/static/images/dulaney.mp4','https://github.com/oviemerlo/ponowebsite/blob/master/ponoEvent/event_marketing/static/images/dulaney.mp4','o2_repository','Dulaney — promotional video','Original O2 promotional video recovered from the legacy source archive. Captions and a verified event association were not supplied.','Archival O2 Dulaney promotional video.','video','video/mp4','/__l5e/assets-v1/35f2afdf-89fe-4b68-93fc-0d24b003da2e/dulaney-promotional.mp4','/__l5e/assets-v1/bdeb6737-63c0-4cbc-8043-f0e5a5c9d027/dulaney-poster.webp',1927600,1935713,478,850,15.000,'93c8a5bb2d0525ac2dc524e549c7107aa0c505f383c8adb5c896720faf69fadd','videos',ARRAY['O2 Entertainment','Dulaney','promotional video'],'approved','published',true,false,'o2-legacy-2026-12-05',NULL),
('android-chrome-192x192.png','ponoEvent/event_marketing/static/images/android-chrome-192x192.png',NULL,'o2_repository','O2 Android icon — 192px','Original legacy brand icon retained in the protected master archive.','O2 Entertainment Android icon, 192 pixels.','image','image/png',NULL,NULL,23793,NULL,192,192,NULL,'a4534f2c7dc73f10005ca54faf7422cebca700b8756e9d02895e2e7e004a21f2','brand',ARRAY['O2 Entertainment','icon'],'approved','archived',false,false,'o2-legacy-2026-12-05',now()),
('android-chrome-512x512.png','ponoEvent/event_marketing/static/images/android-chrome-512x512.png',NULL,'o2_repository','O2 Android icon — 512px','Original legacy brand icon retained in the protected master archive.','O2 Entertainment Android icon, 512 pixels.','image','image/png',NULL,NULL,119712,NULL,512,512,NULL,'0762825c0a732965e70529c97998e54c0f0e97000273d35fdcf678b9aad33d1a','brand',ARRAY['O2 Entertainment','icon'],'approved','archived',false,false,'o2-legacy-2026-12-05',now()),
('apple-touch-icon.png','ponoEvent/event_marketing/static/images/apple-touch-icon.png',NULL,'o2_repository','O2 Apple touch icon','Original legacy brand icon retained in the protected master archive.','O2 Entertainment Apple touch icon.','image','image/png',NULL,NULL,21523,NULL,180,180,NULL,'d5161903b8fefb706d647615a5ac68957df2129f0f043a7093ff09162b76c6a0','brand',ARRAY['O2 Entertainment','icon'],'approved','archived',false,false,'o2-legacy-2026-12-05',now()),
('favicon-16x16.png','ponoEvent/event_marketing/static/images/favicon-16x16.png',NULL,'o2_repository','O2 favicon — 16px','Original legacy browser icon retained in the protected master archive.','O2 Entertainment favicon, 16 pixels.','image','image/png',NULL,NULL,613,NULL,16,16,NULL,'014558915e3c34d40dbb6942198d35b553ebf2ffefecb6b2e7fd103f1ba0f049','brand',ARRAY['O2 Entertainment','favicon'],'approved','archived',false,false,'o2-legacy-2026-12-05',now()),
('favicon-32x32.png','ponoEvent/event_marketing/static/images/favicon-32x32.png',NULL,'o2_repository','O2 favicon — 32px','Original legacy browser icon retained in the protected master archive.','O2 Entertainment favicon, 32 pixels.','image','image/png',NULL,NULL,1491,NULL,32,32,NULL,'66c57364508e315548f7cb4fb664a78ff7275d4abdd83d6ba497656787b37b96','brand',ARRAY['O2 Entertainment','favicon'],'approved','archived',false,false,'o2-legacy-2026-12-05',now()),
('favicon.ico','ponoEvent/event_marketing/static/images/favicon.ico',NULL,'o2_repository','O2 favicon — ICO original','Original legacy browser icon retained in the protected master archive.','Original O2 Entertainment ICO favicon.','image','image/vnd.microsoft.icon',NULL,NULL,15406,NULL,48,48,NULL,'f916c32c104126ca53197178360ec1ddb64938948bf06c9d457d84e258c17478','brand',ARRAY['O2 Entertainment','favicon'],'approved','archived',false,false,'o2-legacy-2026-12-05',now()),
('getReady-poster.jpg','https://o2-stage-and-story.lovable.app/__l5e/assets-v1/c549f969-e91d-485a-ae94-5d9b9a8b907a/getReady-poster.jpg','https://o2-stage-and-story.lovable.app/__l5e/assets-v1/c549f969-e91d-485a-ae94-5d9b9a8b907a/getReady-poster.jpg','o2_public_derivative','Get Ready — recovered video poster','Video poster recovered from the public O2 deployment and retained as an archival thumbnail source.','Poster frame for the O2 Get Ready promotional video.','image','image/webp','/__l5e/assets-v1/e5099616-1326-4fe3-b72f-36a9e8b1f36f/get-ready-poster.webp',NULL,22401,22770,848,480,NULL,'5ca659512459b4d2db85891951282bd96bd71c73de57cb0894255b1290aea989','thumbnails',ARRAY['O2 Entertainment','Get Ready','video poster'],'approved','archived',false,false,'o2-legacy-2026-12-05',now()),
('ThanksGiving-poster.jpg','https://o2-stage-and-story.lovable.app/__l5e/assets-v1/d70f7be5-366c-4579-81f2-b3b10fe1c31c/ThanksGiving-poster.jpg','https://o2-stage-and-story.lovable.app/__l5e/assets-v1/d70f7be5-366c-4579-81f2-b3b10fe1c31c/ThanksGiving-poster.jpg','o2_public_derivative','Thanksgiving — recovered video poster','Video poster recovered from the public O2 deployment and retained as an archival thumbnail source.','Poster frame for the O2 Thanksgiving promotional video.','image','image/webp','/__l5e/assets-v1/eb498901-2122-4ef5-9ed0-0c0a5fe5f5e1/thanksgiving-poster.webp',NULL,57532,59814,480,704,NULL,'e27c4fbb08c973bd872ec915831446ef43ff46bb6a75cf797d80bbc1d873478a','thumbnails',ARRAY['O2 Entertainment','Thanksgiving','video poster'],'approved','archived',false,false,'o2-legacy-2026-12-05',now()),
('dulaney-poster.jpg','https://o2-stage-and-story.lovable.app/__l5e/assets-v1/59852771-aafc-4924-b082-cc0574303aa1/dulaney-poster.jpg','https://o2-stage-and-story.lovable.app/__l5e/assets-v1/59852771-aafc-4924-b082-cc0574303aa1/dulaney-poster.jpg','o2_public_derivative','Dulaney — recovered video poster','Video poster recovered from the public O2 deployment and retained as an archival thumbnail source.','Poster frame for the O2 Dulaney promotional video.','image','image/webp','/__l5e/assets-v1/bdeb6737-63c0-4cbc-8043-f0e5a5c9d027/dulaney-poster.webp',NULL,59991,63908,478,850,NULL,'03a6cb0f76da3ed090f6655fc57a485e16c223c7b65287f3eb9d38e5c18b5571','thumbnails',ARRAY['O2 Entertainment','Dulaney','video poster'],'approved','archived',false,false,'o2-legacy-2026-12-05',now())
ON CONFLICT (checksum_sha256) DO NOTHING;

INSERT INTO public.media_collections (slug,title,description,collection_type,is_published,is_featured,is_demo,seed_batch) VALUES
('o2-promotional-archive','O2 Promotional Archive','Verified original promotional media recovered from the legacy O2 website and source archive. Dates and event associations are shown only when verified.','archive',true,true,false,'o2-legacy-2026-12-05'),
('o2-promotional-videos','Legacy Promotional Videos','Original O2 promotional clips preserved in their full aspect ratio. Captions were not supplied.','archive',true,true,false,'o2-legacy-2026-12-05'),
('canada-tour-artwork','Canada Tour Artwork','Original Canada Tour poster. No current event or ticketing association is implied.','campaign',true,false,false,'o2-legacy-2026-12-05'),
('o2-brand-archive','O2 Brand Archive','Original O2 logo, background artwork and legacy icons. Pono branding remains unchanged.','archive',true,false,false,'o2-legacy-2026-12-05')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.media_collection_items (collection_id,media_id,sort_order)
SELECT c.id,m.id,v.sort_order FROM (VALUES
('o2-promotional-archive','ad1d47b80e7f2a611b3172d2639634c5cd0f939a1b85331c10d17a1be3c1eb66',1),
('o2-promotional-archive','15885e9963be723eac2b4daf67c257ba5e9740c238db55de5079d03a93de8649',2),
('o2-promotional-archive','b19fb125e1695bd8b45c81cf67f03c21aa1207a21a80ca6874a2bbed9b2eadb6',3),
('o2-promotional-archive','93c8a5bb2d0525ac2dc524e549c7107aa0c505f383c8adb5c896720faf69fadd',4),
('o2-promotional-archive','eea4955e7a2ba8b2e2d107e517ba416b988a419407445ed76b7a8a678a35be9b',5),
('o2-promotional-videos','15885e9963be723eac2b4daf67c257ba5e9740c238db55de5079d03a93de8649',1),
('o2-promotional-videos','b19fb125e1695bd8b45c81cf67f03c21aa1207a21a80ca6874a2bbed9b2eadb6',2),
('o2-promotional-videos','93c8a5bb2d0525ac2dc524e549c7107aa0c505f383c8adb5c896720faf69fadd',3),
('canada-tour-artwork','ad1d47b80e7f2a611b3172d2639634c5cd0f939a1b85331c10d17a1be3c1eb66',1),
('o2-brand-archive','ae9c8dc16a898b5ee9c0e7856cc3a0a3a83cc0d12c57bf45e3da6487581b4b49',1),
('o2-brand-archive','06055fe110efd857397c59f442b49e8a898acbb0132bbbee238c581ffade101d',2)
) AS v(collection_slug,checksum,sort_order)
JOIN public.media_collections c ON c.slug=v.collection_slug
JOIN public.media_assets m ON m.checksum_sha256=v.checksum
ON CONFLICT (collection_id,media_id) DO NOTHING;

INSERT INTO public.media_imports (source_asset_key,media_id,migration_status,destination_url,details)
SELECT m.source_path,m.id,'imported',m.storage_url,jsonb_build_object('source_origin',m.source_origin,'checksum_sha256',m.checksum_sha256,'original_bytes',m.original_bytes,'optimized_bytes',m.optimized_bytes,'master_archive','media-library/masters/o2-stage-and-story-master-0bd979ef00595e4d864fb44c69a84b47de386a45.zip')
FROM public.media_assets m WHERE m.seed_batch='o2-legacy-2026-12-05'
ON CONFLICT (source_asset_key) DO UPDATE SET media_id=EXCLUDED.media_id,migration_status='imported',destination_url=EXCLUDED.destination_url,details=EXCLUDED.details,updated_at=now();