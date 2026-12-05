import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { publicDb } from "./pono.server";
import { MEDIA_COLS, resolveMediaUrls } from "./media.server";
import { withHostedMediaUrls } from "./media";
import type { ArchiveEvent, MediaAsset, MediaCollection } from "./media-library";

export const getMediaLibrary = createServerFn({ method: "GET" }).handler(async () => {
  const db = publicDb();
  const [media, collections, archives] = await Promise.all([
    db.from("media_assets").select(MEDIA_COLS).eq("publication_status", "published").eq("rights_status", "approved").order("is_featured", { ascending: false }).order("imported_at", { ascending: false }).limit(500),
    db.from("media_collections").select("id,slug,title,description,collection_type,is_featured,media_collection_items(media_id)").eq("is_published", true).order("is_featured", { ascending: false }).order("title").limit(100),
    db.from("media_event_archives").select("id,slug,title,event_date,venue,address,city,province,description").eq("is_published", true).order("event_date", { ascending: false }).limit(100),
  ]);
  if (media.error) throw media.error;
  if (collections.error) throw collections.error;
  if (archives.error) throw archives.error;
  const assets = await resolveMediaUrls((media.data ?? []) as unknown as (MediaAsset & { storage_bucket: string | null; storage_path: string | null })[]);
  const groups: MediaCollection[] = (collections.data ?? []).map((collection) => ({
    id: collection.id,
    slug: collection.slug,
    title: collection.title,
    description: collection.description,
    collection_type: collection.collection_type,
    is_featured: collection.is_featured,
    media_count: collection.media_collection_items.length,
  }));
  return withHostedMediaUrls({ assets: assets as MediaAsset[], collections: groups, archiveEvents: (archives.data ?? []) as ArchiveEvent[] });
});

export const getArchiveEvent = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ slug: z.string().max(200) }).parse(input))
  .handler(async ({ data }) => {
    const db = publicDb();
    const { data: archive, error } = await db.from("media_event_archives").select("id,slug,title,event_date,venue,address,city,province,description").eq("slug", data.slug).eq("is_published", true).maybeSingle();
    if (error) throw error;
    if (!archive) throw notFound();
    const { data: rows, error: mediaError } = await db.from("media_assets").select(MEDIA_COLS).eq("archive_event_id", archive.id).eq("publication_status", "published").eq("rights_status", "approved").order("imported_at").limit(100);
    if (mediaError) throw mediaError;
    const media = await resolveMediaUrls((rows ?? []) as unknown as (MediaAsset & { storage_bucket: string | null; storage_path: string | null })[]);
    return withHostedMediaUrls({ archive: archive as ArchiveEvent, media: media as MediaAsset[] });
  });
