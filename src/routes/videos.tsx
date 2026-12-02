import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { listVideos } from "@/lib/pono.functions";
import { VideoCard } from "@/components/pono/VideoCard";

const q = queryOptions({ queryKey: ["videos"], queryFn: () => listVideos() });

export const Route = createFileRoute("/videos")({
  head: () => ({ meta: [
    { title: "Gospel Videos — Pono" }, { name: "description", content: "Live gospel performances, worship sessions, interviews and event highlights." },
    { property: "og:title", content: "Gospel Videos — Pono" }, { property: "og:description", content: "Live gospel performances, worship sessions and event highlights." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: Videos,
});

function Videos() {
  const { data } = useSuspenseQuery(q);
  const [cat, setCat] = useState("");
  const cats = [...new Set(data.map((v) => v.category))];
  return (
    <div className="container-pono py-12">
      <h1 className="text-4xl font-extrabold">Videos</h1>
      <p className="mt-2 text-muted-foreground">Performances, worship sessions and event highlights. Entries marked "Sample" are waiting for their video file.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {["", ...cats].map((c) => <button key={c || "all"} onClick={() => setCat(c)} className={`rounded-full border px-4 py-1.5 text-sm ${cat === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{c || "All"}</button>)}
      </div>
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{data.filter((v) => !cat || v.category === cat).map((v) => <VideoCard key={v.id} video={v} />)}</div>
    </div>
  );
}
