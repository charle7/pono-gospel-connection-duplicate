import { describe, expect, it } from "vitest";
import { canPublishMedia, filterMediaAssets, hasValidMediaSignature, sanitizeMediaFilename, type MediaAsset } from "@/lib/media-library";

const base: MediaAsset = {
  id: "1", title: "Canada Tour", description: "Original poster", alt_text: "Poster", media_type: "image", mime_type: "image/webp",
  storage_url: "https://example.com/poster.webp", thumbnail_url: null, original_filename: "Canada Tour.jpeg", source_origin: "o2_repository",
  original_bytes: 153867, optimized_bytes: 151870, width: 1024, height: 1280, duration_seconds: null,
  event_id: null, artist_id: null, category: "posters", tags: ["O2 Entertainment"], is_featured: true, imported_at: "2026-12-05T03:00:00Z",
};

describe("media publication safeguards", () => {
  it("allows approved media to be published", () => {
    expect(canPublishMedia("approved", "published")).toBe(true);
  });

  it("blocks unresolved, restricted and third-party media from publication", () => {
    expect(canPublishMedia("unresolved", "published")).toBe(false);
    expect(canPublishMedia("restricted", "published")).toBe(false);
    expect(canPublishMedia("third_party", "published")).toBe(false);
  });

  it("allows unresolved media to remain a draft", () => {
    expect(canPublishMedia("unresolved", "draft")).toBe(true);
  });
});

describe("media upload validation", () => {
  it("accepts a real PNG signature", () => {
    expect(hasValidMediaSignature(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]), "image/png")).toBe(true);
  });

  it("rejects text renamed as a PNG", () => {
    expect(hasValidMediaSignature(new TextEncoder().encode("not an image"), "image/png")).toBe(false);
  });

  it("sanitizes unsafe filenames without losing the extension", () => {
    expect(sanitizeMediaFilename("../../Canada Tour FINAL.JPEG")).toBe("canada-tour-final.jpeg");
  });
});

describe("media discovery", () => {
  it("searches title, description and tags together", () => {
    expect(filterMediaAssets([base], { search: "canada" })).toHaveLength(1);
    expect(filterMediaAssets([base], { search: "o2 entertainment" })).toHaveLength(1);
    expect(filterMediaAssets([base], { search: "unrelated" })).toHaveLength(0);
  });

  it("applies the concrete type and category filters", () => {
    expect(filterMediaAssets([base], { type: "video" })).toHaveLength(0);
    expect(filterMediaAssets([base], { type: "image", category: "posters" })).toHaveLength(1);
  });

  it("filters media linked to a verified historical archive", () => {
    const archived = { ...base, event_id: null, archive_event_id: "archive-2024" };
    expect(filterMediaAssets([base, archived], { event: "archive-2024" })).toEqual([archived]);
    expect(filterMediaAssets([base, archived], { event: "unverified-event" })).toEqual([]);
  });
});
