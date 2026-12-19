import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { listVideos } from "@/lib/pono.functions";
import { VideoCard } from "@/components/pono/VideoCard";
import { inputCls } from "@/components/pono/Field";

const q = queryOptions({ queryKey: ["videos"], queryFn: () => listVideos() });

export const Route = createFileRoute("/videos")({
  head: () => ({ meta: [
    { title: "Gospel Music Videos — O2 Entertainment" }, { name: "description", content: "Watch gospel and contemporary Christian music videos from 20 artists, with direct YouTube playback and sharing." },
    { property: "og:title", content: "Gospel Music Videos — O2 Entertainment" }, { property: "og:description", content: "Search and watch gospel and contemporary Christian videos on O2 Entertainment." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: Videos,
});

function Videos() {
  const { data } = useSuspenseQuery(q);
  const [genre, setGenre] = useState("");
  const [search, setSearch] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const genres = [...new Set(data.map((v) => v.category))].sort();
  const term = search.trim().toLowerCase();
  const filtered = data.filter((v) => {
    const matchesSearch = !term || v.title.toLowerCase().includes(term) || v.artists?.name.toLowerCase().includes(term);
    return matchesSearch && (!genre || v.category === genre) && (!featuredOnly || v.featured);
  });
  return (
    <div className="container-pono py-12">
      <h1 className="text-4xl font-extrabold">Gospel videos</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">Watch gospel and contemporary Christian songs from 20 artists. Videos play here through YouTube’s privacy-enhanced player.</p>
      <div className="relative mt-6 max-w-xl">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search by artist or song title" placeholder="Search by artist or song title" className={inputCls + " pl-11"} />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {["", ...genres].map((g) => <button key={g || "all"} onClick={() => setGenre(g)} className={`rounded-full border px-4 py-1.5 text-sm ${genre === g ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{g || "All genres"}</button>)}
        <label className="ml-auto flex items-center gap-2 text-sm"><input type="checkbox" checked={featuredOnly} onChange={(e) => setFeaturedOnly(e.target.checked)} />Featured only</label>
      </div>
      <p className="mt-5 text-sm text-muted-foreground">{filtered.length} video{filtered.length === 1 ? "" : "s"}</p>
      {filtered.length ? <div className="mt-5 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((v) => <VideoCard key={v.id} video={v} />)}</div> : <div className="mt-8 rounded-2xl border border-border bg-card p-10 text-center text-muted-foreground">No videos match your search.</div>}
    </div>
  );
}
