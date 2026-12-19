import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ExternalLink, MapPin } from "lucide-react";
import { getArtist } from "@/lib/pono.functions";
import { EventCard } from "@/components/pono/EventCard";
import { VideoCard } from "@/components/pono/VideoCard";
import { videoIdFor } from "@/lib/youtube";
import { MediaGallery } from "@/components/pono/MediaGallery";

const q = (slug: string) => queryOptions({ queryKey: ["artist", slug], queryFn: () => getArtist({ data: { slug } }) });

export const Route = createFileRoute("/artists/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(q(params.slug)),
  head: ({ loaderData }) => {
    const a = loaderData?.artist;
    if (!a) return { meta: [{ title: "Artist — O2 Entertainment" }, { name: "robots", content: "noindex" }] };
    const d = `${a.name} — ${a.genre}. Biography, music videos and related artists on O2 Entertainment.`;
    return { meta: [{ title: `${a.name} — ${a.genre} | O2 Entertainment` }, { name: "description", content: d }, { property: "og:title", content: `${a.name} — O2 Entertainment` }, { property: "og:description", content: d }, { property: "og:type", content: "profile" }, { name: "twitter:card", content: "summary_large_image" }] };
  },
  errorComponent: () => <div className="container-pono py-24 text-center">This artist didn't load. Please try again.</div>,
  notFoundComponent: () => <div className="container-pono py-24 text-center"><h1 className="text-3xl font-bold">Artist not found</h1><Link to="/artists" className="mt-4 inline-block text-primary">Browse artists</Link></div>,
  component: ArtistPage,
});

function ArtistPage() {
  const { slug } = Route.useParams();
  const { data: { artist: a, events, videos, related, media } } = useSuspenseQuery(q(slug));
  const upcoming = events.filter((e) => new Date(e.ends_at) > new Date());
  const featuredVideo = videos[0];
  const featuredId = featuredVideo ? videoIdFor(featuredVideo) : null;
  return (
    <>
      <section className="relative isolate bg-ink text-ink-foreground">
        {a.cover_url && <img src={a.cover_url} alt="" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-35" />}
        <div className="container-pono flex flex-col items-start gap-6 py-16 sm:flex-row sm:items-end">
          {a.photo_url ? <img src={a.photo_url} alt={a.name} className="size-40 rounded-full bg-secondary object-cover ring-4 ring-gold" /> : <div className="grid size-40 shrink-0 place-items-center rounded-full bg-gold text-accent-foreground ring-4 ring-gold"><span className="font-display text-5xl font-bold">{a.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}</span></div>}
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-gold">{a.genre}</p>
            <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">{a.name}</h1>
            <p className="mt-2 flex items-center gap-1 opacity-80"><MapPin className="size-4" />{a.city} · Artist profile</p>
          </div>
        </div>
      </section>
      <div className="container-pono mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">Biography</h2>
          {a.bio.split("\n\n").map((p, k) => <p key={k} className="mt-4 leading-relaxed">{p}</p>)}
          {upcoming.length > 0 && <><h2 className="mt-12 text-2xl font-bold">Upcoming appearances</h2><div className="mt-6 grid gap-6 sm:grid-cols-2">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</div></>}
          {videos.length > 0 && (<><h2 className="mt-12 text-2xl font-bold">{videos.length === 1 ? "Featured video" : "Verified videos"}</h2><div className="mt-6 grid gap-6 sm:grid-cols-2">{videos.map((v) => <VideoCard key={v.id} video={v} />)}</div></>)}
          {media.length > 0 && <><h2 className="mt-12 text-2xl font-bold">Media archive</h2><p className="mt-2 text-sm text-muted-foreground">Verified photographs, promotional content and performance media associated with this profile.</p><div className="mt-6"><MediaGallery items={media} showFilters={false} /></div></>}
          {related.length > 0 && <><h2 className="mt-12 text-2xl font-bold">Related artists</h2><div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">{related.map((r) => <Link key={r.id} to="/artists/$slug" params={{ slug: r.slug }} className="rounded-xl border border-border bg-card p-3 text-center hover:border-primary"><div className="mx-auto aspect-square max-w-28 overflow-hidden rounded-full bg-secondary">{r.photo_url && <img src={r.photo_url} alt="" loading="lazy" className="size-full object-cover" />}</div><p className="mt-2 text-sm font-semibold">{r.name}</p><p className="text-xs text-muted-foreground">{r.genre}</p></Link>)}</div></>}
        </div>
        <aside className="h-fit rounded-2xl border border-border bg-card p-6">
          <h2 className="font-bold">Listen & discover</h2>
          <p className="mt-2 text-sm text-muted-foreground">Music videos play on YouTube. This directory profile does not imply the artist’s endorsement of O2 Entertainment.</p>
          {featuredId && <a href={`https://www.youtube.com/watch?v=${featuredId}`} target="_blank" rel="noreferrer" className="mt-4 flex items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-center font-semibold text-primary-foreground">Watch on YouTube<ExternalLink className="size-4" /></a>}
          {a.booking_available && <Link to="/contact" search={{ subject: `Booking inquiry: ${a.name}` }} className="mt-4 block rounded-full border border-border py-2.5 text-center font-semibold">Send booking inquiry</Link>}
          <div className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">
            {a.photo_url && a.photo_source_url ? <p>Photo: <a href={a.photo_source_url} target="_blank" rel="noreferrer" className="underline">{a.photo_attribution || "Wikimedia Commons"}</a>{a.photo_license ? ` · ${a.photo_license}` : ""}</p> : <p>Portrait pending a verified license. No unrelated image is shown.</p>}
          </div>
        </aside>
      </div>
    </>
  );
}
