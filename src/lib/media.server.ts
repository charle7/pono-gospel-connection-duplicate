
export const MEDIA_COLS = "id,title,description,alt_text,media_type,mime_type,storage_url,thumbnail_url,storage_bucket,storage_path,original_filename,source_origin,original_bytes,optimized_bytes,width,height,duration_seconds,event_id,artist_id,archive_event_id,category,tags,is_featured,imported_at,events(id,title,slug),artists(id,name,slug),archive_events:media_event_archives!media_assets_archive_event_id_fkey(id,title,slug,event_date)";

type StoredMedia = {
  storage_url: string | null;
  thumbnail_url: string | null;
  storage_bucket: string | null;
  storage_path: string | null;
};

/** Signs only published private uploads; imported CDN media keeps its existing URL. */
export async function resolveMediaUrls<T extends StoredMedia>(rows: T[]) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const resolved = await Promise.all(rows.map(async (row) => {
    if (!row.storage_bucket || !row.storage_path) return row;
    const { data, error } = await db.storage.from(row.storage_bucket).createSignedUrl(row.storage_path, 3600).catch(() => ({ data: null, error: true }));

    return { ...row, storage_url: error || !data ? null : data.signedUrl };
  }));
  return resolved.map(({ storage_bucket: _bucket, storage_path: _path, ...row }) => row);
}
