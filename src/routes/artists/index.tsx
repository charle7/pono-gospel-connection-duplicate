import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { listArtists } from "@/lib/pono.functions";

const q = queryOptions({ queryKey: ["artists"], queryFn: () => listArtists() });

export const Route = createFileRoute("/artists/")({
  head: () => ({ meta: [
    { title: "Gospel Artists Directory — Pono" }, { name: "description", content: "Discover gospel singers, choirs and worship bands performing across Canada." },
    { property: "og:title", content: "Gospel Artists — Pono" }, { property: "og:description", content: "Gospel singers, choirs and worship bands across Canada." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: Artists,
});

function Artists() {
  const { data } = useSuspenseQuery(q);
  const [genre, setGenre] = useState("");
  const genres = [...new Set(data.map((a) => a.genre))].sort();
  const list = data.filter((a) => !genre || a.genre === genre);
  return (
    <div className="container-pono py-12">
      <h1 className="text-4xl font-extrabold">Gospel artists</h1>
      <p className="mt-2 text-muted-foreground">Sample artist profiles for the Pono demo. All artists shown are fictional.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {["", ...genres].map((g) => <button key={g || "all"} onClick={() => setGenre(g)} className={`rounded-full border px-4 py-1.5 text-sm ${genre === g ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{g || "All genres"}</button>)}
      </div>
      <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
        {list.map((a) => (
          <Link key={a.id} to="/artists/$slug" params={{ slug: a.slug }} className="group overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border">
            <div className="aspect-square overflow-hidden bg-ink">{a.photo_url && <img src={a.photo_url} alt={a.name} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />}</div>
            <div className="p-4"><p className="font-semibold">{a.name}</p><p className="text-sm text-primary">{a.genre}</p><p className="text-xs text-muted-foreground">{a.city}{a.featured ? " · Featured" : ""}</p></div>
          </Link>
        ))}
      </div>
    </div>
  );
}
