import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { normalizeYouTubeUrl } from "./youtube";

export type VideoHealthResult = {
  id: string;
  title: string;
  videoId: string | null;
  status: string;
  httpStatus: number | null;
  metadataTitle: string | null;
  channel: string | null;
  error: string | null;
};

/** oEmbed verifies public metadata only; it never claims that playback was observed. */
export async function checkVideoHealth(db: SupabaseClient<Database>, ids?: string[]): Promise<VideoHealthResult[]> {
  let query = db.from("videos").select("id,title,video_url,youtube_video_id,youtube_embed_url,verification_status,published").order("sort_order").limit(50);
  if (ids?.length) query = query.in("id", ids);
  const { data: videos, error } = await query;
  if (error) throw error;
  const results: VideoHealthResult[] = [];

  for (const video of videos ?? []) {
    const checkedAt = new Date().toISOString();
    let result: VideoHealthResult = { id: video.id, title: video.title, videoId: video.youtube_video_id, status: "pending", httpStatus: null, metadataTitle: null, channel: null, error: null };
    try {
      const normalized = normalizeYouTubeUrl(video.video_url ?? "");
      result.videoId = normalized.videoId;
      const response = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(normalized.watchUrl)}&format=json`, { headers: { Accept: "application/json" } });
      result.httpStatus = response.status;
      if (!response.ok) {
        result.status = response.status === 404 || response.status === 403 ? "unavailable" : "pending";
        result.error = response.status === 404 || response.status === 403 ? "YouTube reports that this video is unavailable." : `YouTube metadata check returned HTTP ${response.status}; playback was not verified.`;
        const { error: updateError } = await db.from("videos").update({
          youtube_video_id: normalized.videoId,
          youtube_embed_url: normalized.embedUrl,
          thumbnail_url: normalized.thumbnailUrl,
          verification_status: result.status,
          last_checked_at: checkedAt,
          last_playback_error: result.error,
          ...(result.status === "unavailable" ? { published: false } : {}),
        }).eq("id", video.id);
        if (updateError) throw updateError;
      } else {
        const metadata = await response.json() as { title?: string; author_name?: string };
        result.metadataTitle = metadata.title ?? null;
        result.channel = metadata.author_name ?? null;
        result.status = video.verification_status === "verified" ? "verified" : "pending";
        const { error: updateError } = await db.from("videos").update({
          youtube_video_id: normalized.videoId,
          youtube_embed_url: normalized.embedUrl,
          thumbnail_url: normalized.thumbnailUrl,
          verification_status: result.status,
          last_checked_at: checkedAt,
        }).eq("id", video.id);
        if (updateError) throw updateError;
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "The metadata check failed.";
      const invalid = /valid YouTube|video ID|Only YouTube|Search, channel/.test(message);
      result = { ...result, status: invalid ? "invalid_url" : "pending", error: invalid ? message : `Metadata service unavailable; no playback conclusion was made. ${message}` };
      const { error: updateError } = await db.from("videos").update({ verification_status: result.status, last_checked_at: checkedAt, last_playback_error: result.error, ...(invalid ? { published: false } : {}) }).eq("id", video.id);
      if (updateError) throw updateError;
    }
    const details = result.error ?? `Metadata available from ${result.channel ?? "YouTube"}: ${result.metadataTitle ?? "title returned"}. Playback not tested by this check.`;
    const { error: historyError } = await db.from("video_verification_checks").insert({ video_id: video.id, check_type: "metadata", status: result.status, details });
    if (historyError) throw historyError;
    results.push(result);
  }
  return results;
}
