import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { inputCls } from "../Field";

type AssetOption = { id: string; title: string };
type EventOption = { id: string; title: string; is_demo: boolean };
type ArtistOption = { id: string; name: string };
type ArchiveOption = { id: string; title: string; event_date: string | null };

function slugify(title: string): string {
  return title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}

export function CollectionManager({ assets, events, artists, archives }: { assets: AssetOption[]; events: EventOption[]; artists: ArtistOption[]; archives: ArchiveOption[] }) {
  const qc = useQueryClient();
  const collections = useQuery({
    queryKey: ["admin-media-collections"],
    queryFn: async () => {
      const { data, error } = await supabase.from("media_collections").select("id,title,description,collection_type,is_published,is_featured,events(title),artists(name),media_event_archives(title,event_date),media_collection_items(id,media_id,sort_order,media_assets(title))").order("title");
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-media-collections"] });
  const create = useMutation({
    mutationFn: async (form: FormData) => {
      const title = String(form.get("title") ?? "").trim();
      if (!title) throw new Error("Collection title is required.");
      const { error } = await supabase.from("media_collections").insert({
        slug: slugify(title), title, description: String(form.get("description") ?? "").trim() || null,
        collection_type: String(form.get("collection_type") ?? "archive"), is_published: form.get("is_published") === "on",
        event_id: String(form.get("event_id") ?? "") || null, artist_id: String(form.get("artist_id") ?? "") || null,
        archive_event_id: String(form.get("archive_event_id") ?? "") || null, is_demo: false,
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Collection created"); refresh(); },
    onError: (error) => toast.error(error.message),
  });
  const toggle = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) => {
      const { error } = await supabase.from("media_collections").update({ is_published: published, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (error) => toast.error(error.message),
  });
  const addItem = useMutation({
    mutationFn: async ({ collectionId, mediaId, order }: { collectionId: string; mediaId: string; order: number }) => {
      if (!mediaId) throw new Error("Choose a media item first.");
      const { error } = await supabase.from("media_collection_items").insert({ collection_id: collectionId, media_id: mediaId, sort_order: order });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Added to collection"); refresh(); },
    onError: (error) => toast.error((error as Error & { code?: string }).code === "23505" ? "That item is already in this collection." : error.message),
  });
  const removeCollection = useMutation({
    mutationFn: async (id: string) => {
      const { error: itemsError } = await supabase.from("media_collection_items").delete().eq("collection_id", id);
      if (itemsError) throw itemsError;
      const { error } = await supabase.from("media_collections").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Collection removed"); refresh(); },
    onError: (error) => toast.error(error.message),
  });
  const removeItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("media_collection_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (error) => toast.error(error.message),
  });

  return (
    <section className="grid gap-5">
      <div><h3 className="text-xl font-bold">Photo albums and video collections</h3><p className="mt-1 text-sm text-muted-foreground">Group media for verified events, artists, campaigns or historical archives. Unapproved items stay hidden even inside published collections.</p></div>
      <form onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; create.mutate(new FormData(form)); form.reset(); }} className="grid gap-3 rounded-2xl border border-border bg-card p-5 md:grid-cols-2">
        <label className="grid gap-1 text-sm">Title<input name="title" required className={inputCls} /></label>
        <label className="grid gap-1 text-sm">Type<select name="collection_type" className={inputCls}><option value="archive">Archive</option><option value="event">Event</option><option value="artist">Artist</option><option value="concert">Concert</option><option value="campaign">Campaign</option></select></label>
        <label className="grid gap-1 text-sm md:col-span-2">Description<textarea name="description" rows={2} className={inputCls} /></label>
        <label className="grid gap-1 text-sm">Verified event<select name="event_id" className={inputCls}><option value="">None</option>{events.map((event) => <option key={event.id} value={event.id} disabled={event.is_demo}>{event.title}{event.is_demo ? " (sample — unavailable)" : ""}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Verified artist<select name="artist_id" className={inputCls}><option value="">None</option>{artists.map((artist) => <option key={artist.id} value={artist.id}>{artist.name}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Historical event archive<select name="archive_event_id" className={inputCls}><option value="">None</option>{archives.map((archive) => <option key={archive.id} value={archive.id}>{archive.title}{archive.event_date ? ` (${archive.event_date})` : ""}</option>)}</select></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" />Publish collection</label>
        <div className="text-right"><button className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"><Plus className="mr-1 inline size-4" />Create collection</button></div>
      </form>
      <div className="grid gap-4 lg:grid-cols-2">
        {collections.data?.map((collection) => (
          <article key={collection.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-3"><div><h4 className="text-lg font-bold">{collection.title}</h4><p className="text-xs capitalize text-muted-foreground">{collection.collection_type}{collection.events?.title ? ` · ${collection.events.title}` : ""}{collection.artists?.name ? ` · ${collection.artists.name}` : ""}{collection.media_event_archives?.title ? ` · ${collection.media_event_archives.title}` : ""}</p></div><div className="flex shrink-0 items-center gap-3"><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={collection.is_published} onChange={(e) => toggle.mutate({ id: collection.id, published: e.target.checked })} />Published</label><button onClick={() => { if (window.confirm(`Delete “${collection.title}” and its item list? Original media is kept.`)) removeCollection.mutate(collection.id); }} aria-label={`Delete collection ${collection.title}`} className="text-xs text-destructive">Delete</button></div></div>
            <p className="mt-2 text-sm text-muted-foreground">{collection.description}</p>
            <ul className="mt-4 grid gap-2">{collection.media_collection_items.sort((a, b) => a.sort_order - b.sort_order).map((item) => <li key={item.id} className="flex items-center justify-between gap-3 rounded-lg bg-secondary px-3 py-2 text-sm"><span>{item.media_assets?.title ?? "Removed media"}</span><button onClick={() => removeItem.mutate(item.id)} aria-label={`Remove ${item.media_assets?.title ?? "media"} from ${collection.title}`}><X className="size-4" /></button></li>)}</ul>
            <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; addItem.mutate({ collectionId: collection.id, mediaId: String(new FormData(form).get("media_id") ?? ""), order: collection.media_collection_items.length }); }}>
              <select name="media_id" aria-label={`Add media to ${collection.title}`} className={inputCls}><option value="">Choose media</option>{assets.map((asset) => <option key={asset.id} value={asset.id}>{asset.title}</option>)}</select>
              <button className="shrink-0 rounded-full border border-border px-3 text-sm font-semibold">Add</button>
            </form>
          </article>
        ))}
      </div>
    </section>
  );
}
