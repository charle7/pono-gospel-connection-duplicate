export type MediaAsset = {
  id: string;
  title: string;
  description: string | null;
  alt_text: string;
  media_type: "image" | "video" | "external_video" | "audio" | "document";
  mime_type: string;
  storage_url: string | null;
  thumbnail_url: string | null;
  original_filename: string;
  source_origin: string;
  original_bytes: number;
  optimized_bytes: number | null;
  width: number | null;
  height: number | null;
  duration_seconds: number | null;
  event_id: string | null;
  artist_id: string | null;
  archive_event_id?: string | null;
  category: string;
  tags: string[];
  is_featured: boolean;
  imported_at: string;
  events?: { id: string; title: string; slug: string } | null;
  artists?: { id: string; name: string; slug: string } | null;
  archive_events?: { id: string; title: string; slug: string; event_date: string | null } | null;
};

export type ArchiveEvent = {
  id: string;
  slug: string;
  title: string;
  event_date: string | null;
  venue: string | null;
  address: string | null;
  city: string | null;
  province: string | null;
  description: string | null;
};

export type MediaCollection = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  collection_type: string;
  is_featured: boolean;
  media_count: number;
};

export type MediaFilters = {
  search?: string;
  type?: string;
  category?: string;
  event?: string;
  artist?: string;
  featured?: boolean;
};

export function canPublishMedia(rightsStatus: string, publicationStatus: string): boolean {
  return publicationStatus !== "published" || rightsStatus === "approved";
}

export function filterMediaAssets(items: MediaAsset[], filters: MediaFilters): MediaAsset[] {
  const term = filters.search?.trim().toLowerCase() ?? "";
  return items.filter((item) => {
    const haystack = [item.title, item.description, item.original_filename, item.category, item.events?.title, item.artists?.name, ...item.tags]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return (!term || haystack.includes(term))
      && (!filters.type || item.media_type === filters.type)
      && (!filters.category || item.category === filters.category)
      && (!filters.event || item.event_id === filters.event || item.archive_event_id === filters.event)
      && (!filters.artist || item.artist_id === filters.artist)
      && (!filters.featured || item.is_featured);
  });
}

export function sanitizeMediaFilename(filename: string): string {
  const normalized = filename.normalize("NFKD").replace(/[^A-Za-z0-9._-]/g, "-").toLowerCase();
  const dot = normalized.lastIndexOf(".");
  const ext = dot > 0 ? normalized.slice(dot).replace(/[^a-z0-9.]/g, "") : "";
  const stem = (dot > 0 ? normalized.slice(0, dot) : normalized).replace(/[^a-z0-9_-]/g, "-").replace(/-+/g, "-").replace(/^[-_.]+|[-_.]+$/g, "");
  return `${(stem || "media").slice(0, 100)}${ext.slice(0, 12)}`;
}

export function titleFromFilename(filename: string): string {
  const stem = filename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
  return stem ? stem.replace(/\b\w/g, (letter) => letter.toUpperCase()) : "Untitled media";
}

function startsWithBytes(bytes: Uint8Array, expected: number[]): boolean {
  return expected.every((value, index) => bytes[index] === value);
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.slice(start, end));
}

/** Checks file signatures rather than trusting an uploaded filename or MIME label alone. */
export function hasValidMediaSignature(bytes: Uint8Array, mimeType: string): boolean {
  if (mimeType === "image/jpeg") return startsWithBytes(bytes, [0xff, 0xd8, 0xff]);
  if (mimeType === "image/png") return startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47]);
  if (mimeType === "image/gif") return ascii(bytes, 0, 4) === "GIF8";
  if (mimeType === "image/webp") return ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP";
  if (mimeType === "video/mp4" || mimeType === "video/quicktime") return ascii(bytes, 4, 8) === "ftyp";
  if (mimeType === "video/webm") return startsWithBytes(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
  return false;
}

export function formatMediaDuration(seconds: number | null): string {
  if (seconds === null) return "Duration not supplied";
  const rounded = Math.round(seconds);
  return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, "0")}`;
}
