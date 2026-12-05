import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Eye, FileUp, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { canPublishMedia, hasValidMediaSignature, sanitizeMediaFilename, titleFromFilename, type MediaAsset } from "@/lib/media-library";
import { inputCls } from "../Field";
import { CollectionManager } from "./CollectionManager";

const card = "rounded-2xl border border-border bg-card p-5";
const button = "rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const MAX_FILE_BYTES = 200 * 1024 * 1024;

async function sha256(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function measureMedia(file: File): Promise<{ width: number | null; height: number | null; duration: number | null }> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve) => {
      const element = document.createElement(file.type.startsWith("video/") ? "video" : "img");
      if (element instanceof HTMLVideoElement) element.preload = "metadata";
      const done = (width: number | null, height: number | null, duration: number | null) => resolve({ width, height, duration });
      element.onloadedmetadata = () => {
        if (element instanceof HTMLVideoElement) done(element.videoWidth || null, element.videoHeight || null, Number.isFinite(element.duration) ? Math.round(element.duration * 1000) / 1000 : null);
      };
      element.onload = () => {
        if (element instanceof HTMLImageElement) done(element.naturalWidth || null, element.naturalHeight || null, null);
      };
      element.onerror = () => done(null, null, null);
      element.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function MediaManager() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [preview, setPreview] = useState<{ title: string; description: string | null; type: string; url: string } | null>(null);
  const media = useQuery({
    queryKey: ["admin-media-assets"],
    queryFn: async () => {
      const { data, error } = await supabase.from("media_assets").select("*").order("imported_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
  });
  const events = useQuery({
    queryKey: ["admin-media-events"],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("id,title,is_demo").order("starts_at");
      if (error) throw error;
      return data;
    },
  });
  const artists = useQuery({
    queryKey: ["admin-media-artists"],
    queryFn: async () => {
      const { data, error } = await supabase.from("artists").select("id,name").eq("publication_status", "published").order("name");
      if (error) throw error;
      return data;
    },
  });
  const archives = useQuery({
    queryKey: ["admin-media-event-archives"],
    queryFn: async () => {
      const { data, error } = await supabase.from("media_event_archives").select("id,title,event_date").order("event_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const imports = useQuery({
    queryKey: ["admin-media-imports"],
    queryFn: async () => {
      const { data, error } = await supabase.from("media_imports").select("id,source_asset_key,migration_status,processing_error,attempt_count,last_attempt_at").order("last_attempt_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });

  const upload = useMutation({
    mutationFn: async ({ files, category, rights }: { files: File[]; category: string; rights: string }) => {
      if (!user) throw new Error("Sign in again before uploading.");
      let completed = 0;
      const failures: string[] = [];
      for (const file of files) {
        try {
          if (file.size > MAX_FILE_BYTES) throw new Error("exceeds the 200 MB limit");
          const signature = new Uint8Array(await file.slice(0, 16).arrayBuffer());
          if (!hasValidMediaSignature(signature, file.type)) throw new Error("file contents do not match a supported image or video type");
          const checksum = await sha256(file);
          const { data: duplicate, error: duplicateError } = await supabase.from("media_assets").select("id").eq("checksum_sha256", checksum).maybeSingle();
          if (duplicateError) throw duplicateError;
          if (duplicate) throw new Error("duplicates an existing asset");
          const path = `uploads/${user.id}/${crypto.randomUUID()}-${sanitizeMediaFilename(file.name)}`;
          const stored = await supabase.storage.from("media-library").upload(path, file, { contentType: file.type, upsert: false });
          if (stored.error) throw stored.error;
          const dimensions = await measureMedia(file);
          const title = titleFromFilename(file.name);
          const inserted = await supabase.from("media_assets").insert({
            original_filename: file.name, source_path: path, source_origin: "admin_upload", title,
            description: "Admin-uploaded media. Review its metadata and associations before publishing.", alt_text: title,
            media_type: file.type.startsWith("video/") ? "video" : "image", mime_type: file.type,
            storage_bucket: "media-library", storage_path: path, original_bytes: file.size,
            width: dimensions.width, height: dimensions.height, duration_seconds: dimensions.duration,
            checksum_sha256: checksum, category, tags: ["admin upload"], rights_status: rights,
            publication_status: "draft", is_demo: false,
          });
          if (inserted.error) {
            await supabase.storage.from("media-library").remove([path]);
            throw inserted.error;
          }
          completed += 1;
        } catch (error) {
          failures.push(`${file.name}: ${error instanceof Error ? error.message : "upload failed"}`);
        }
      }
      return { completed, failures };
    },
    onSuccess: ({ completed, failures }) => {
      if (completed) toast.success(`${completed} file${completed === 1 ? "" : "s"} uploaded as drafts`);
      if (failures.length) toast.error(failures.join(" · "));
      qc.invalidateQueries({ queryKey: ["admin-media-assets"] });
    },
    onError: (error) => toast.error(error.message),
  });

  const save = useMutation({
    mutationFn: async ({ id, form }: { id: string; form: FormData }) => {
      const rights = String(form.get("rights_status"));
      const publication = String(form.get("publication_status"));
      if (!canPublishMedia(rights, publication)) throw new Error("Approve usage rights before publishing this asset.");
      const tags = String(form.get("tags") ?? "").split(",").map((tag) => tag.trim()).filter(Boolean);
      const { error } = await supabase.from("media_assets").update({
        title: String(form.get("title") ?? "").trim(), alt_text: String(form.get("alt_text") ?? "").trim(),
        description: String(form.get("description") ?? "").trim() || null,
        category: String(form.get("category") ?? "archive").trim() || "archive", tags,
        event_id: String(form.get("event_id") ?? "") || null, artist_id: String(form.get("artist_id") ?? "") || null,
        archive_event_id: String(form.get("archive_event_id") ?? "") || null,
        rights_status: rights, publication_status: publication, is_featured: form.get("is_featured") === "on",
        archived_at: publication === "archived" ? new Date().toISOString() : null, updated_at: new Date().toISOString(),
      }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Media saved"); qc.invalidateQueries({ queryKey: ["admin-media-assets"] }); },
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: async ({ id, path }: { id: string; path: string | null }) => {
      const { error } = await supabase.from("media_assets").delete().eq("id", id);
      if (error) throw error;
      if (path) {
        const { error: cleanupError } = await supabase.storage.from("media-library").remove([path]);
        if (cleanupError) throw new Error("The library record was removed, but its private file could not be cleaned up.");
      }
    },
    onSuccess: () => { toast.success("Media record removed"); qc.invalidateQueries({ queryKey: ["admin-media-assets"] }); },
    onError: (error) => toast.error(error.message),
  });

  const openPreview = async (row: MediaAsset & { storage_bucket: string | null; storage_path: string | null; rights_status?: string }) => {
    let url = row.storage_url;
    if (row.storage_bucket && row.storage_path) {
      const { data, error } = await supabase.storage.from(row.storage_bucket).createSignedUrl(row.storage_path, 600);
      if (error) { toast.error(error.message); return; }
      url = data.signedUrl;
    }
    if (!url) { toast.error("This original is stored only in the protected source archive."); return; }
    setPreview({ title: row.title, description: row.description, type: row.media_type, url });
  };

  return (
    <section className="grid gap-8">
      <div>
        <h2 className="text-2xl font-bold">Multimedia library</h2>
        <p className="mt-1 text-sm text-muted-foreground">Upload one file or a batch, review metadata and rights, then publish. New uploads remain drafts and private until approved.</p>
      </div>
      <form onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const input = form.elements.namedItem("files");
        const files = input instanceof HTMLInputElement && input.files ? Array.from(input.files) : [];
        if (!files.length) { toast.error("Choose at least one image or video."); return; }
        const data = new FormData(form);
        upload.mutate({ files, category: String(data.get("category")), rights: String(data.get("rights_status")) });
        form.reset();
      }} className={card + " grid gap-4"}>
        <h3 className="flex items-center gap-2 text-lg font-bold"><FileUp className="size-5" />Upload photographs or videos</h3>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="grid gap-1 text-sm md:col-span-3">Files<input name="files" type="file" multiple required accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.mov" className={inputCls} /></label>
          <label className="grid gap-1 text-sm">Category<select name="category" className={inputCls}><option value="photographs">Photographs</option><option value="posters">Posters</option><option value="videos">Videos</option><option value="brand">Brand artwork</option><option value="archive">General archive</option></select></label>
          <label className="grid gap-1 text-sm">Usage rights<select name="rights_status" className={inputCls}><option value="unresolved">Needs review</option><option value="approved">Approved for reuse</option></select></label>
          <div className="flex items-end"><button disabled={upload.isPending} className={button}>{upload.isPending ? "Uploading…" : "Upload as drafts"}</button></div>
        </div>
        <p className="text-xs text-muted-foreground">JPEG, PNG, WebP, GIF, MP4, WebM or MOV; 200 MB per file. File signatures and SHA-256 checksums are checked. Duplicate files are rejected.</p>
      </form>

      <div className="grid gap-4">
        <h3 className="text-xl font-bold">Manage media ({media.data?.length ?? 0})</h3>
        <p className="text-sm text-muted-foreground">Only verified associations should be saved. Fictional sample events are disabled to prevent accidental archival links.</p>
        {media.data?.map((row) => (
          <form key={row.id} onSubmit={(e) => { e.preventDefault(); save.mutate({ id: row.id, form: new FormData(e.currentTarget) }); }} className={card + " grid gap-3"}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><p className="font-semibold">{row.title}</p><p className="truncate text-xs text-muted-foreground">{row.original_filename} · {row.source_origin} · {row.checksum_sha256.slice(0, 12)}…</p></div>
              <div className="flex gap-2">
                <button type="button" onClick={() => void openPreview(row as unknown as MediaAsset & { storage_bucket: string | null; storage_path: string | null })} className="rounded-full border border-border px-3 py-1.5 text-sm"><Eye className="mr-1 inline size-4" />Preview</button>
                <button type="button" onClick={() => { if (window.confirm(`Remove “${row.title}” from the media library?`)) remove.mutate({ id: row.id, path: row.storage_path }); }} className="rounded-full border border-border px-3 py-1.5 text-sm text-destructive"><Trash2 className="inline size-4" /><span className="sr-only">Remove {row.title}</span></button>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="grid gap-1 text-xs">Title<input name="title" required defaultValue={row.title} className={inputCls} /></label>
              <label className="grid gap-1 text-xs">Alternative text<input name="alt_text" defaultValue={row.alt_text} className={inputCls} /></label>
              <label className="grid gap-1 text-xs md:col-span-2">Description<textarea name="description" defaultValue={row.description ?? ""} rows={2} className={inputCls} /></label>
              <label className="grid gap-1 text-xs">Category<input name="category" defaultValue={row.category} className={inputCls} /></label>
              <label className="grid gap-1 text-xs">Tags, separated by commas<input name="tags" defaultValue={row.tags.join(", ")} className={inputCls} /></label>
              <label className="grid gap-1 text-xs">Associated event<select name="event_id" defaultValue={row.event_id ?? ""} className={inputCls}><option value="">No verified event</option>{events.data?.map((event) => <option key={event.id} value={event.id} disabled={event.is_demo}>{event.title}{event.is_demo ? " (sample — unavailable)" : ""}</option>)}</select></label>
              <label className="grid gap-1 text-xs">Associated artist<select name="artist_id" defaultValue={row.artist_id ?? ""} className={inputCls}><option value="">No verified artist</option>{artists.data?.map((artist) => <option key={artist.id} value={artist.id}>{artist.name}</option>)}</select></label>
              <label className="grid gap-1 text-xs">Historical event archive<select name="archive_event_id" defaultValue={row.archive_event_id ?? ""} className={inputCls}><option value="">No verified archive</option>{archives.data?.map((archive) => <option key={archive.id} value={archive.id}>{archive.title}{archive.event_date ? ` (${archive.event_date})` : ""}</option>)}</select></label>
              <label className="grid gap-1 text-xs">Usage rights<select name="rights_status" defaultValue={row.rights_status} className={inputCls}><option value="unresolved">Needs review</option><option value="approved">Approved</option><option value="restricted">Restricted</option><option value="third_party">Third-party reference only</option></select></label>
              <label className="grid gap-1 text-xs">Publication<select name="publication_status" defaultValue={row.publication_status} className={inputCls}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
            </div>
            <div className="flex items-center justify-between gap-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_featured" defaultChecked={row.is_featured} />Featured</label><button className={button}>Save media</button></div>
          </form>
        ))}
      </div>

      <CollectionManager assets={media.data ?? []} events={events.data ?? []} artists={artists.data ?? []} archives={archives.data ?? []} />

      <section className={card}>
        <h3 className="text-lg font-bold">Migration and duplicate review</h3>
        <p className="mt-1 text-sm text-muted-foreground">Every recovered source has a unique SHA-256 checksum. Import attempts and failures remain visible here.</p>
        <div className="mt-4 grid gap-2">{imports.data?.map((row) => <div key={row.id} className="grid gap-1 rounded-xl bg-secondary p-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto]"><span className="truncate">{row.source_asset_key}</span><span className="font-semibold capitalize">{row.migration_status.replaceAll("_", " ")}{row.attempt_count > 1 ? ` · ${row.attempt_count} attempts` : ""}</span>{row.processing_error && <p className="text-destructive sm:col-span-2">{row.processing_error}</p>}</div>)}</div>
      </section>

      <Dialog open={!!preview} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        {preview && <DialogContent className="max-h-[94vh] max-w-5xl overflow-y-auto"><DialogTitle>{preview.title}</DialogTitle><DialogDescription>{preview.description}</DialogDescription>{preview.type === "video" ? <video src={preview.url} controls autoPlay playsInline className="max-h-[72vh] w-full rounded-xl bg-ink object-contain"><Play /></video> : <img src={preview.url} alt={preview.title} className="max-h-[72vh] w-full rounded-xl bg-secondary object-contain" />}</DialogContent>}
      </Dialog>
    </section>
  );
}
