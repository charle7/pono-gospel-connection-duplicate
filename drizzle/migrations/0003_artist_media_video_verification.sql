ALTER TABLE public.artists
  ADD COLUMN photo_source_url text,
  ADD COLUMN photo_attribution text,
  ADD COLUMN photo_license text,
  ADD COLUMN publication_status text NOT NULL DEFAULT 'published';

ALTER TABLE public.videos
  ADD COLUMN youtube_video_id text,
  ADD COLUMN youtube_embed_url text,
  ADD COLUMN verification_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN last_verified_at timestamp with time zone,
  ADD COLUMN last_checked_at timestamp with time zone,
  ADD COLUMN last_playback_error text;

ALTER TABLE public.videos
  ADD CONSTRAINT videos_youtube_id_format CHECK (youtube_video_id IS NULL OR youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  ADD CONSTRAINT videos_no_search_or_channel_urls CHECK (video_url IS NULL OR video_url !~* 'youtube\.com/(results|channel|playlist|@)'),
  ADD CONSTRAINT videos_watch_url_matches_id CHECK (youtube_video_id IS NULL OR video_url = 'https://www.youtube.com/watch?v=' || youtube_video_id),
  ADD CONSTRAINT videos_embed_url_matches_id CHECK (youtube_video_id IS NULL OR youtube_embed_url = 'https://www.youtube-nocookie.com/embed/' || youtube_video_id),
  ADD CONSTRAINT videos_verification_status_valid CHECK (verification_status IN ('pending', 'verified', 'embedding_restricted', 'unavailable', 'invalid_url', 'replacement_required'));

CREATE UNIQUE INDEX videos_youtube_video_id_unique_idx ON public.videos (youtube_video_id) WHERE youtube_video_id IS NOT NULL;
CREATE INDEX artists_publication_status_idx ON public.artists (publication_status, sort_order);
CREATE INDEX videos_verification_status_idx ON public.videos (verification_status, published);

CREATE TABLE public.video_verification_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  checked_at timestamp with time zone NOT NULL DEFAULT now(),
  check_type text NOT NULL,
  status text NOT NULL,
  details text NOT NULL DEFAULT '',
  error_code integer
);

GRANT SELECT, INSERT ON public.video_verification_checks TO authenticated;
GRANT ALL ON public.video_verification_checks TO service_role;

ALTER TABLE public.video_verification_checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read video verification history"
ON public.video_verification_checks FOR SELECT TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins record video verification history"
ON public.video_verification_checks FOR INSERT TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE INDEX video_verification_checks_video_idx ON public.video_verification_checks (video_id, checked_at DESC);