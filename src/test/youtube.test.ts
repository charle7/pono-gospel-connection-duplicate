import { describe, expect, it } from "vitest";
import { normalizeYouTubeUrl, playbackErrorMessage, statusForPlaybackError } from "@/lib/youtube";

describe("YouTube video sources", () => {
  it("normalizes a direct watch URL to the exact watch and privacy-enhanced embed URLs", () => {
    expect(normalizeYouTubeUrl("https://www.youtube.com/watch?v=3aD8OK07iIY")).toEqual({
      videoId: "3aD8OK07iIY",
      watchUrl: "https://www.youtube.com/watch?v=3aD8OK07iIY",
      embedUrl: "https://www.youtube-nocookie.com/embed/3aD8OK07iIY",
      thumbnailUrl: "https://i.ytimg.com/vi/3aD8OK07iIY/maxresdefault.jpg",
    });
  });

  it("normalizes short-form URLs without inventing an ID", () => {
    expect(normalizeYouTubeUrl("https://youtu.be/n4ggKHAK_xk?t=4").videoId).toBe("n4ggKHAK_xk");
    expect(normalizeYouTubeUrl("https://www.youtube.com/shorts/n4ggKHAK_xk").videoId).toBe("n4ggKHAK_xk");
    expect(normalizeYouTubeUrl("https://www.youtube-nocookie.com/embed/n4ggKHAK_xk").videoId).toBe("n4ggKHAK_xk");
  });

  it("rejects YouTube search-result URLs", () => {
    expect(() => normalizeYouTubeUrl("https://www.youtube.com/results?search_query=gospel")).toThrow(/Search, channel and playlist/);
  });

  it("rejects channel and playlist URLs", () => {
    expect(() => normalizeYouTubeUrl("https://www.youtube.com/@KirkFranklin")).toThrow(/Search, channel and playlist/);
    expect(() => normalizeYouTubeUrl("https://www.youtube.com/playlist?list=123")).toThrow(/Search, channel and playlist/);
  });

  it("rejects malformed video IDs", () => {
    expect(() => normalizeYouTubeUrl("https://www.youtube.com/watch?v=not-an-id")).toThrow(/exactly 11/);
  });

  it("maps YouTube embedding errors to actionable statuses", () => {
    expect(statusForPlaybackError(100)).toBe("unavailable");
    expect(statusForPlaybackError(101)).toBe("embedding_restricted");
    expect(statusForPlaybackError(150)).toBe("embedding_restricted");
    expect(statusForPlaybackError(153)).toBe("invalid_url");
    expect(playbackErrorMessage(150)).toMatch(/does not allow embedded playback/);
  });
});
