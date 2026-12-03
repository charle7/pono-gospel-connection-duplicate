import { useEffect, useRef, useState } from "react";
import { ExternalLink, Play, RotateCcw } from "lucide-react";
import type { Video } from "@/lib/pono";
import { playbackErrorMessage, statusForPlaybackError, videoIdFor } from "@/lib/youtube";

export type PlaybackResult = { ok: true } | { ok: false; code: number; message: string; status: string };

type Player = { destroy: () => void; getIframe: () => HTMLIFrameElement };
type PlayerOptions = {
  videoId: string;
  host: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady: () => void;
    onStateChange: (event: { data: number }) => void;
    onError: (event: { data: number }) => void;
  };
};
type YouTubeApi = { Player: new (element: HTMLElement, options: PlayerOptions) => Player; PlayerState: { PLAYING: number } };

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YouTubeApi> | null = null;
function loadYouTubeApi(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<YouTubeApi>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error("YouTube’s player did not initialize."));
    };
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => { apiPromise = null; reject(new Error("YouTube’s player could not be loaded. Check your connection and try again.")); };
      document.head.appendChild(script);
    }
    window.setTimeout(() => {
      if (!window.YT?.Player) { apiPromise = null; reject(new Error("YouTube took too long to respond. Try again or watch directly on YouTube.")); }
    }, 15000);
  });
  return apiPromise;
}

export function GospelVideoPlayer({ video, autoStart = false, onResult }: { video: Video; autoStart?: boolean; onResult?: (result: PlaybackResult) => void }) {
  const id = videoIdFor(video);
  const [started, setStarted] = useState(autoStart);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "playing" | "error">(autoStart ? "loading" : "idle");
  const [error, setError] = useState("");
  const [thumbnail, setThumbnail] = useState(video.thumbnail_url || (id ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` : ""));
  const mount = useRef<HTMLDivElement>(null);
  const resultCallback = useRef(onResult);
  resultCallback.current = onResult;

  useEffect(() => {
    if (!started || !id || !mount.current) return;
    let disposed = false;
    let player: Player | null = null;
    let reported = false;
    setState("loading");
    setError("");
    loadYouTubeApi().then((YT) => {
      if (disposed || !mount.current) return;
      player = new YT.Player(mount.current, {
        videoId: id,
        host: "https://www.youtube-nocookie.com",
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, enablejsapi: 1, origin: window.location.origin },
        events: {
          onReady: () => {
            if (disposed) return;
            const iframe = player?.getIframe();
            iframe?.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen");
            iframe?.setAttribute("referrerPolicy", "strict-origin-when-cross-origin");
            iframe?.setAttribute("title", `${video.artists?.name ? `${video.artists.name} — ` : ""}${video.title}`);
            if (iframe) iframe.allowFullscreen = true;
            setState("ready");
          },
          onStateChange: (event) => {
            if (disposed || event.data !== YT.PlayerState.PLAYING) return;
            setState("playing");
            if (!reported) { reported = true; resultCallback.current?.({ ok: true }); }
          },
          onError: (event) => {
            if (disposed) return;
            const message = playbackErrorMessage(event.data);
            setError(message);
            setState("error");
            if (!reported) { reported = true; resultCallback.current?.({ ok: false, code: event.data, message, status: statusForPlaybackError(event.data) }); }
          },
        },
      });
    }).catch((e: Error) => {
      if (disposed) return;
      setError(e.message);
      setState("error");
      if (!reported) { reported = true; resultCallback.current?.({ ok: false, code: 0, message: e.message, status: "pending" }); }
    });
    return () => { disposed = true; player?.destroy(); };
  }, [started, attempt, id, video.title, video.artists?.name]);

  const watchUrl = id ? `https://www.youtube.com/watch?v=${id}` : null;
  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-xl bg-ink" data-video-id={id ?? ""} data-playback-state={state}>
        {started && id ? <div ref={mount} className="absolute inset-0 size-full [&_iframe]:size-full" /> : (
          <button type="button" className="group absolute inset-0 size-full text-left" onClick={() => { setStarted(true); setState("loading"); }} aria-label={`Play ${video.artists?.name ? `${video.artists.name} — ` : ""}${video.title}`}>
            {thumbnail && <img src={thumbnail} alt="" loading="lazy" className="size-full object-cover" onError={() => { if (id && !thumbnail.endsWith("/hqdefault.jpg")) setThumbnail(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`); else setThumbnail(""); }} />}
            <span className="absolute inset-0 bg-ink/25" />
            <span className="absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-gold text-accent-foreground shadow-card transition group-hover:scale-105"><Play className="size-7 fill-current" /></span>
          </button>
        )}
        {state === "loading" && <div className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/45 text-sm font-semibold text-ink-foreground" role="status">Loading YouTube player…</div>}
      </div>
      {state === "ready" && <p className="mt-2 text-xs text-muted-foreground">Player ready. Press play in the video if your browser blocked automatic playback.</p>}
      {state === "playing" && <p className="mt-2 text-xs font-medium text-primary" role="status">Playback verified — this video is playing.</p>}
      {error && (
        <div className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          <p>{error}</p>
          <button type="button" className="mt-2 inline-flex items-center gap-1 font-semibold underline" onClick={() => { setAttempt((n) => n + 1); setStarted(true); }}><RotateCcw className="size-3.5" />Try again</button>
        </div>
      )}
      {watchUrl && <a href={watchUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Watch on YouTube<ExternalLink className="size-4" /></a>}
    </div>
  );
}
