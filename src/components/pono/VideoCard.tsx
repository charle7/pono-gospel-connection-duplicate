import { Play } from "lucide-react";
import { useState } from "react";
import type { Video } from "@/lib/pono";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

function embed(url: string) {
  const yt = url.match(/(?:youtu\.be\/|v=)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?autoplay=1`;
  return null;
}

export function VideoCard({ video, large = false }: { video: Video; large?: boolean }) {
  const [open, setOpen] = useState(false);
  const src = video.video_url;
  return (
    <>
      <button onClick={() => setOpen(true)} className="group block w-full text-left">
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-ink">
          {video.thumbnail_url && <img src={video.thumbnail_url} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
          <div className="absolute inset-0 bg-ink/30" />
          <span className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-gold text-accent-foreground shadow-card"><Play className="size-6 fill-current" /></span>
          <span className="absolute bottom-3 right-3 rounded bg-ink/80 px-2 py-0.5 text-xs text-ink-foreground">{video.duration}</span>
          {!src && <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-2.5 py-0.5 text-xs text-ink-foreground">Sample · video to be added</span>}
        </div>
        <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-primary">{video.category}</p>
        <h3 className={`mt-1 font-semibold ${large ? "text-lg" : ""}`}>{video.title}</h3>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>{video.title}</DialogTitle>
          <DialogDescription>{video.description}</DialogDescription>
          {src ? (
            embed(src) ? (
              <iframe src={embed(src)!} title={video.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen className="aspect-video w-full rounded-lg" />
            ) : (
              <video src={src} controls autoPlay playsInline className="aspect-video w-full rounded-lg bg-ink" />
            )
          ) : (
            <div className="grid aspect-video place-items-center rounded-lg bg-muted p-6 text-center text-sm text-muted-foreground">
              This is a demonstration entry. No video file has been added yet, so there is nothing to play. An administrator can add an MP4, YouTube or Vimeo link to make it playable.
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
