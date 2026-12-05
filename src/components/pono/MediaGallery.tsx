import { useMemo, useState } from "react";
import { Image as ImageIcon, Play, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { inputCls } from "./Field";
import { filterMediaAssets, formatMediaDuration, type MediaAsset } from "@/lib/media-library";

const filterButton = "rounded-full border border-border bg-card px-4 py-1.5 text-sm";
const activeFilterButton = "rounded-full border border-primary bg-primary px-4 py-1.5 text-sm text-primary-foreground";

export function MediaGallery({ items, showFilters = true, emptyMessage = "No media matches your search." }: { items: MediaAsset[]; showFilters?: boolean; emptyMessage?: string }) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [event, setEvent] = useState("");
  const [artist, setArtist] = useState("");
  const [featured, setFeatured] = useState(false);
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const categories = useMemo(() => [...new Set(items.map((item) => item.category))].sort(), [items]);
  const events = useMemo(() => [...new Map(items.flatMap((item) => item.events ? [[item.events.id, item.events] as const] : [])).values()], [items]);
  const archiveEvents = useMemo(() => [...new Map(items.flatMap((item) => item.archive_events ? [[item.archive_events.id, item.archive_events] as const] : [])).values()], [items]);
  const eventOptions = [...events.map((item) => ({ id: item.id, title: item.title })), ...archiveEvents.map((item) => ({ id: item.id, title: `${item.title} (archive)` }))];
  const artists = useMemo(() => [...new Map(items.flatMap((item) => item.artists ? [[item.artists.id, item.artists] as const] : [])).values()], [items]);
  const filtered = filterMediaAssets(items, { search, type, category, event, artist, featured });

  return (
    <>
      {showFilters && (
        <div className="grid gap-5">
          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search media" placeholder="Search titles, tags, artists or events" className={inputCls + " pl-11"} />
          </div>
          <div className="flex flex-wrap items-center gap-2" aria-label="Media type filters">
            {[["", "All media"], ["image", "Photographs & posters"], ["video", "Videos"]].map(([value, label]) => <button key={value || "all"} onClick={() => setType(value!)} className={type === value ? activeFilterButton : filterButton}>{label}</button>)}
            <label className="ml-auto flex items-center gap-2 text-sm"><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />Featured only</label>
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Media category filters">
            <button onClick={() => setCategory("")} className={!category ? activeFilterButton : filterButton}>All categories</button>
            {categories.map((value) => <button key={value} onClick={() => setCategory(value)} className={category === value ? activeFilterButton : filterButton}>{value === "posters" ? "Posters" : value === "videos" ? "Promotional videos" : value === "brand" ? "Brand artwork" : value}</button>)}
          </div>
          {(eventOptions.length > 0 || artists.length > 0) && <div className="flex flex-wrap gap-3">
            {eventOptions.length > 0 && <select aria-label="Filter media by event" value={event} onChange={(e) => setEvent(e.target.value)} className={inputCls + " max-w-xs"}><option value="">All associated events</option>{eventOptions.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select>}
            {artists.length > 0 && <select aria-label="Filter media by artist" value={artist} onChange={(e) => setArtist(e.target.value)} className={inputCls + " max-w-xs"}><option value="">All associated artists</option>{artists.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}
          </div>}
        </div>
      )}
      <p className="mt-5 text-sm text-muted-foreground">{filtered.length} item{filtered.length === 1 ? "" : "s"}</p>
      {filtered.length ? <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((item) => <MediaCard key={item.id} item={item} onOpen={() => setSelected(item)} />)}</div> : <div className="mt-8 rounded-2xl border border-border bg-card p-10 text-center text-muted-foreground">{emptyMessage}</div>}
      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        {selected && <DialogContent className="max-h-[94vh] w-[calc(100%-1rem)] max-w-6xl overflow-y-auto p-4 sm:p-6">
          <DialogTitle className="pr-8">{selected.title}</DialogTitle>
          <DialogDescription>{selected.description}</DialogDescription>
          <MediaPreview item={selected} />
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <span>{selected.media_type === "video" ? formatMediaDuration(selected.duration_seconds) : `${selected.width ?? "?"} × ${selected.height ?? "?"}`}</span>
            <span className="capitalize">{selected.category}</span>
            <span>Original: {selected.original_filename}</span>
            {selected.source_origin.startsWith("o2_") && <span>Archival O2 material · not an upcoming event</span>}
          </div>
        </DialogContent>}
      </Dialog>
    </>
  );
}

function MediaCard({ item, onOpen }: { item: MediaAsset; onOpen: () => void }) {
  const image = item.media_type === "video" ? item.thumbnail_url : item.storage_url;
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <button onClick={onOpen} className="group relative grid aspect-[4/3] w-full place-items-center overflow-hidden bg-secondary" aria-label={`Open ${item.title}`}>
        {image ? <img src={image} alt={item.alt_text || item.title} loading="lazy" decoding="async" className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.02]" /> : <ImageIcon className="size-10 text-muted-foreground" />}
        {item.media_type === "video" && <span className="absolute inset-0 grid place-items-center bg-ink/15"><span className="grid size-14 place-items-center rounded-full bg-gold text-accent-foreground shadow-card"><Play className="ml-1 size-6" fill="currentColor" /></span></span>}
      </button>
      <div className="p-4">
        <div className="flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-secondary px-2.5 py-1 capitalize">{item.category}</span>{item.source_origin.startsWith("o2_") && <span className="rounded-full bg-secondary px-2.5 py-1">Original archive</span>}</div>
        <h3 className="mt-3 text-lg font-bold">{item.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
        <button onClick={onOpen} className="mt-3 text-sm font-semibold text-primary">{item.media_type === "video" ? "Play video" : "View full image"}</button>
      </div>
    </article>
  );
}

function MediaPreview({ item }: { item: MediaAsset }) {
  const [failed, setFailed] = useState(false);
  if (item.media_type === "video") {
    if (!item.storage_url || failed) return <div className="rounded-xl bg-secondary p-8 text-center"><p>This video could not be loaded.</p>{item.storage_url && <a href={item.storage_url} target="_blank" rel="noreferrer" className="mt-3 inline-block font-semibold text-primary">Open the video file</a>}</div>;
    return <video key={item.id} src={item.storage_url} poster={item.thumbnail_url ?? undefined} controls autoPlay playsInline preload="metadata" onError={() => setFailed(true)} className="max-h-[70vh] w-full rounded-xl bg-ink object-contain">Your browser does not support video playback. Captions were not supplied for this archival video.</video>;
  }
  return item.storage_url ? <img src={item.storage_url} alt={item.alt_text || item.title} className="max-h-[72vh] w-full rounded-xl bg-secondary object-contain" /> : <div className="rounded-xl bg-secondary p-8 text-center">The original is preserved in the private archive; no web image is available.</div>;
}
