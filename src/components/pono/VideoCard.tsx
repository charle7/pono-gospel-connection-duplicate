import { ExternalLink, Play, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Video } from "@/lib/pono";
import { videoIdFor } from "@/lib/youtube";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { GospelVideoPlayer } from "./GospelVideoPlayer";

export function VideoCard({ video, large = false }: { video: Video; large?: boolean }) {
  const [open, setOpen] = useState(false);
  const id = videoIdFor(video);
  const initialThumbnail = video.thumbnail_url || (id ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` : "");
  const [thumbnail, setThumbnail] = useState(initialThumbnail);
  const artist = video.artists?.name;
  const watchUrl = id ? `https://www.youtube.com/watch?v=${id}` : video.video_url;
  const share = async () => {
    if (!watchUrl) return;
    const data = { title: `${artist ? `${artist} — ` : ""}${video.title}`, text: `Watch ${video.title}${artist ? ` by ${artist}` : ""} on O2 Entertainment`, url: watchUrl };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(watchUrl); toast.success("Video link copied"); }
    } catch (e) {
      if (e instanceof Error && e.name !== "AbortError") toast.error("Could not share the link. Use Watch on YouTube instead.");
    }
  };
  return (
    <article>
      <button type="button" onClick={() => setOpen(true)} className="group block w-full text-left" aria-label={`Play ${artist ? `${artist} — ` : ""}${video.title}`}>
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-ink">
          {thumbnail && <img src={thumbnail} alt={`${artist ? `${artist} — ` : ""}${video.title} thumbnail`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" onError={() => { if (id && !thumbnail.endsWith("/hqdefault.jpg")) setThumbnail(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`); else setThumbnail(""); }} />}
          <div className="absolute inset-0 bg-ink/30" />
          <span className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-gold text-accent-foreground shadow-card"><Play className="size-6 fill-current" /></span>
          {video.duration && <span className="absolute bottom-3 right-3 rounded bg-ink/80 px-2 py-0.5 text-xs text-ink-foreground">{video.duration}</span>}
        </div>
        {artist && <p className="mt-3 text-sm font-semibold">{artist}</p>}
        <h3 className={`mt-1 font-semibold ${large ? "text-lg" : ""}`}>{video.title}</h3>
        <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-primary">{video.category}</p>
      </button>
      <div className="mt-2 flex items-center gap-4">
        {watchUrl && <a href={watchUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">Watch on YouTube<ExternalLink className="size-3" /></a>}
        {watchUrl && <button type="button" onClick={share} className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-primary"><Share2 className="size-3" />Share</button>}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>{artist ? `${artist} — ` : ""}{video.title}</DialogTitle>
          <DialogDescription>{video.description}</DialogDescription>
          {id ? <GospelVideoPlayer video={video} autoStart /> : video.video_url ? (
            <video src={video.video_url} controls autoPlay playsInline className="aspect-video w-full rounded-lg bg-ink" />
          ) : <div className="grid aspect-video place-items-center rounded-lg bg-muted p-6 text-center text-sm text-muted-foreground">No valid video source has been added.</div>}
          {watchUrl && <button type="button" onClick={share} className="inline-flex w-fit items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold"><Share2 className="size-4" />Share video</button>}
        </DialogContent>
      </Dialog>
    </article>
  );
}
