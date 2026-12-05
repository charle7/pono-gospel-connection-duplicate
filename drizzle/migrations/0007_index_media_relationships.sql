CREATE INDEX media_collections_artist_idx ON public.media_collections (artist_id) WHERE artist_id IS NOT NULL;
CREATE INDEX media_collections_event_idx ON public.media_collections (event_id) WHERE event_id IS NOT NULL;
CREATE INDEX media_imports_duplicate_of_idx ON public.media_imports (duplicate_of) WHERE duplicate_of IS NOT NULL;