import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Play, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { normalizeYouTubeUrl, VIDEO_STATUS_LABELS } from "@/lib/youtube";
import { checkVideoMetadata } from "@/lib/video.functions";
import { inputCls } from "../Field";
import { GospelVideoPlayer, type PlaybackResult } from "../GospelVideoPlayer";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type AdminVideo = Database["public"]["Tables"]["videos"]["Row"] & { artists: { name: string; slug: string; genre: string } | null };
type ArtistOption = { id: string; name: string; genre: string };
const btn = "rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60";
const outline = "rounded-full border border-border px-4 py-2 text-sm font-semibold disabled:opacity-60";

export function VideoManager() {
  const qc = useQueryClient();
  const checkMetadata = useServerFn(checkVideoMetadata);
  const [preview, setPreview] = useState<AdminVideo | null>(null);
  const videos = useQuery({
    queryKey: ["admin-videos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("videos").select("*, artists(name,slug,genre)").order("sort_order").limit(200);
      if (error) throw error;
      return data as unknown as AdminVideo[];
    },
  });
  const artists = useQuery({
    queryKey: ["admin-video-artists"],
    queryFn: async () => {
      const { data, error } = await supabase.from("artists").select("id,name,genre").order("sort_order").limit(200);
      if (error) throw error;
      return data as ArtistOption[];
    },
  });
  const history = useQuery({
    queryKey: ["admin-video-history"],
    queryFn: async () => {
      const { data, error } = await supabase.from("video_verification_checks").select("*").order("checked_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-videos"] }); qc.invalidateQueries({ queryKey: ["admin-video-history"] }); qc.invalidateQueries({ queryKey: ["videos"] }); qc.invalidateQueries({ queryKey: ["home"] }); };

  const add = useMutation({
    mutationFn: async (f: FormData) => {
      const normalized = normalizeYouTubeUrl(String(f.get("url") ?? ""));
      const artistId = String(f.get("artist_id") ?? "");
      const artist = artists.data?.find((a) => a.id === artistId);
      const title = String(f.get("title") ?? "").trim();
      if (!title || !artist) throw new Error("Choose an artist and enter a video title.");
      const nextOrder = Math.max(-1, ...(videos.data ?? []).map((v) => v.sort_order)) + 1;
      const { error } = await supabase.from("videos").insert({
        title, description: `Watch “${title}” by ${artist.name} on YouTube.`, category: artist.genre, duration: "",
        artist_id: artist.id, video_url: normalized.watchUrl, youtube_video_id: normalized.videoId, youtube_embed_url: normalized.embedUrl,
        thumbnail_url: normalized.thumbnailUrl, verification_status: "pending", sort_order: nextOrder, featured: false, published: false, is_demo: false,
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Video added as an unpublished draft"); refresh(); },
    onError: (e) => toast.error(e.message),
  });

  const save = useMutation({
    mutationFn: async ({ video, f }: { video: AdminVideo; f: FormData }) => {
      const normalized = normalizeYouTubeUrl(String(f.get("url") ?? ""));
      const artistId = String(f.get("artist_id") ?? "") || null;
      const artist = artists.data?.find((a) => a.id === artistId);
      const title = String(f.get("title") ?? "").trim();
      if (!title) throw new Error("Enter a video title.");
      const changed = normalized.videoId !== video.youtube_video_id;
      const { error } = await supabase.from("videos").update({
        title, artist_id: artistId, category: artist?.genre ?? video.category,
        video_url: normalized.watchUrl, youtube_video_id: normalized.videoId, youtube_embed_url: normalized.embedUrl, thumbnail_url: normalized.thumbnailUrl,
        sort_order: Number(f.get("sort_order")), featured: f.get("featured") === "on", published: f.get("published") === "on",
        verification_status: changed ? "pending" : String(f.get("verification_status") ?? video.verification_status),
        ...(changed ? { last_verified_at: null, last_playback_error: null } : {}),
      }).eq("id", video.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Video saved"); refresh(); },
    onError: (e) => toast.error(e.message),
  });

  const record = useMutation({
    mutationFn: async ({ video, result }: { video: AdminVideo; result: PlaybackResult }) => {
      const now = new Date().toISOString();
      if (result.ok) {
        const { error } = await supabase.from("videos").update({ verification_status: "verified", last_verified_at: now, last_checked_at: now, last_playback_error: null }).eq("id", video.id);
        if (error) throw error;
        await supabase.from("video_verification_checks").insert({ video_id: video.id, check_type: "playback", status: "verified", details: "YouTube reported the PLAYING state in the admin preview." });
      } else {
        const { error } = await supabase.from("videos").update({ verification_status: result.status, last_checked_at: now, last_playback_error: result.message, ...(result.status === "unavailable" ? { published: false } : {}) }).eq("id", video.id);
        if (error) throw error;
        await supabase.from("video_verification_checks").insert({ video_id: video.id, check_type: "playback", status: result.status, details: result.message, error_code: result.code || null });
      }
    },
    onSuccess: (_, { result }) => { if (result.ok) toast.success("Playback verified"); refresh(); },
    onError: (e) => toast.error(e.message),
  });

  const checkAll = useMutation({
    mutationFn: async () => await checkMetadata({ data: { ids: (videos.data ?? []).map((v) => v.id) } }),
    onSuccess: (results) => { toast.success(`Checked ${results.length} video metadata records. Playback still needs individual testing.`); refresh(); },
    onError: (e) => toast.error(e.message),
  });

  const issueCount = (videos.data ?? []).filter((v) => v.verification_status !== "verified").length;
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-bold">Video library ({videos.data?.length ?? 0})</h2><p className="mt-1 text-sm text-muted-foreground">Check All verifies YouTube metadata only. Use Test Video and observe playback to mark Verified Playable.</p></div>
        <button type="button" disabled={checkAll.isPending || !videos.data?.length} onClick={() => checkAll.mutate()} className={outline}><RefreshCw className={`mr-2 inline size-4 ${checkAll.isPending ? "animate-spin" : ""}`} />Check All Videos</button>
      </div>
      {issueCount > 0 && <p className="mt-3 rounded-xl bg-secondary p-3 text-sm">{issueCount} video{issueCount === 1 ? " needs" : "s need"} playback verification or attention.</p>}

      <form onSubmit={(e) => { e.preventDefault(); add.mutate(new FormData(e.currentTarget)); e.currentTarget.reset(); }} className="mt-5 grid gap-3 rounded-2xl border border-border bg-card p-4 lg:grid-cols-[1fr_1fr_1.5fr_auto] lg:items-end">
        <label className="grid gap-1 text-xs">Song or video title<input name="title" required className={inputCls} /></label>
        <label className="grid gap-1 text-xs">Artist<select name="artist_id" required className={inputCls}><option value="">Choose artist</option>{artists.data?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        <label className="grid gap-1 text-xs">Direct YouTube URL<input name="url" type="url" required placeholder="https://www.youtube.com/watch?v=…" className={inputCls} /></label>
        <button className={btn} disabled={add.isPending}>Add video</button>
      </form>

      <div className="mt-5 grid gap-4">
        {videos.data?.map((v) => {
          const checks = (history.data ?? []).filter((h) => h.video_id === v.id).slice(0, 3);
          return (
            <form key={`${v.id}-${v.video_url}-${v.title}-${v.sort_order}-${v.verification_status}-${artists.data?.length ?? 0}`} onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; save.mutate({ video: v, f: new FormData(form) }, { onSuccess: () => form.reset() }); }} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{v.artists?.name ?? "No artist"} — {v.title}</p><span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{VIDEO_STATUS_LABELS[v.verification_status] ?? v.verification_status}</span></div>
              <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <label className="grid gap-1 text-xs">Title<input name="title" defaultValue={v.title} required className={inputCls} /></label>
                <label className="grid gap-1 text-xs">Artist<select name="artist_id" defaultValue={v.artist_id ?? ""} className={inputCls}><option value="">No artist</option>{artists.data?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
                <label className="grid gap-1 text-xs md:col-span-2">Direct YouTube URL<input name="url" defaultValue={v.video_url ?? ""} required className={inputCls} /></label>
                <label className="grid gap-1 text-xs">Display order<input name="sort_order" type="number" min={0} defaultValue={v.sort_order} required className={inputCls} /></label>
                <label className="grid gap-1 text-xs">Verification<select name="verification_status" defaultValue={v.verification_status} className={inputCls}>{Object.entries(VIDEO_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                <div className="flex flex-wrap items-center gap-4 text-sm"><label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={v.featured} />Featured</label><label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={v.published} />Published</label></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2"><button className={btn} disabled={save.isPending || !artists.data}>Save</button><button type="button" className={outline} onClick={() => setPreview(v)}><Play className="mr-2 inline size-4" />Test Video</button>{v.video_url && <a href={v.video_url} target="_blank" rel="noreferrer" className={outline}>Open YouTube</a>}</div>
              <p className="mt-2 text-xs text-muted-foreground">ID: {v.youtube_video_id ?? "—"} · Last checked: {v.last_checked_at ? new Date(v.last_checked_at).toLocaleString("en-CA") : "Never"}{v.last_playback_error ? ` · ${v.last_playback_error}` : ""}</p>
              {checks.length > 0 && <details className="mt-2 text-xs"><summary className="cursor-pointer font-semibold">Verification history</summary><ul className="mt-2 grid gap-1 text-muted-foreground">{checks.map((h) => <li key={h.id}>{new Date(h.checked_at).toLocaleString("en-CA")} · {h.check_type} · {VIDEO_STATUS_LABELS[h.status] ?? h.status} — {h.details}</li>)}</ul></details>}
            </form>
          );
        })}
      </div>

      <Dialog open={!!preview} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>Test: {preview?.artists?.name} — {preview?.title}</DialogTitle>
          <DialogDescription>A Verified Playable status is recorded only when YouTube reports actual playback. Embedding or geographic availability outside this test environment is not inferred.</DialogDescription>
          {preview && <GospelVideoPlayer video={preview} autoStart onResult={(result) => record.mutate({ video: preview, result })} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}
