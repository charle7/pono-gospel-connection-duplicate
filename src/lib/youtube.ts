export type NormalizedYouTube = {
  videoId: string;
  watchUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
};

const ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

/** Accept only a direct video URL or bare ID and return one canonical database shape. */
export function normalizeYouTubeUrl(raw: string): NormalizedYouTube {
  const value = raw.trim();
  let videoId = ID_PATTERN.test(value) ? value : "";

  if (!videoId) {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new Error("Enter a valid YouTube video URL or 11-character video ID.");
    }
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0] ?? "";
    } else if (["youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com"].includes(host)) {
      if (/^\/(results|channel|playlist|user|feed|@)/i.test(url.pathname)) {
        throw new Error("Search, channel and playlist URLs are not video sources. Paste a direct video URL.");
      }
      if (url.pathname === "/watch") videoId = url.searchParams.get("v") ?? "";
      else {
        const match = url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})(?:\/|$)/i);
        videoId = match?.[1] ?? "";
      }
    } else {
      throw new Error("Only YouTube video URLs are accepted here.");
    }
  }

  if (!ID_PATTERN.test(videoId)) throw new Error("The YouTube video ID must contain exactly 11 valid characters.");
  return {
    videoId,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
  };
}

export function videoIdFor(video: { youtube_video_id?: string | null; video_url?: string | null }): string | null {
  if (video.youtube_video_id && ID_PATTERN.test(video.youtube_video_id)) return video.youtube_video_id;
  if (!video.video_url) return null;
  try {
    return normalizeYouTubeUrl(video.video_url).videoId;
  } catch {
    return null;
  }
}

export const VIDEO_STATUS_LABELS: Record<string, string> = {
  verified: "Verified Playable",
  pending: "Pending Verification",
  embedding_restricted: "Embedding Restricted",
  unavailable: "Video Unavailable",
  invalid_url: "Invalid URL",
  replacement_required: "Replacement Required",
};

export function playbackErrorMessage(code: number): string {
  if (code === 100) return "This video was removed, made private, or is unavailable.";
  if (code === 101 || code === 150) return "The video owner does not allow embedded playback.";
  if (code === 153) return "YouTube could not verify the player’s client identification or referrer.";
  return `YouTube could not play this video (error ${code}).`;
}

export function statusForPlaybackError(code: number): string {
  if (code === 100) return "unavailable";
  if (code === 101 || code === 150) return "embedding_restricted";
  if (code === 153) return "invalid_url";
  return "replacement_required";
}
