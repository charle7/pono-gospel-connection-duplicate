import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { getArtist } from "@/lib/pono.functions";
import { EventCard } from "@/components/pono/EventCard";
import { VideoCard } from "@/components/pono/VideoCard";

const q = (slug: string) => queryOptions({ queryKey: ["artist", slug], queryFn: () => getArtist({ data: { slug } }) });

export const Route = createFileRoute("/artists/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(q(params.slug)),
  head: ({ loaderData }) => {
    const a = loaderData?.artist;
    if (!a) return { meta: [{ title: "Artist — Pono" }, { name: "robots", content: "noindex" }] };
    const d = `${a.name} — ${a.genre} from ${a.city}. Upcoming events, videos and booking on Pono.`;
    return { meta: [{ title: `${a.name} — ${a.genre} | Pono` }, { name: "description", content: d }, { property: "og:title", content: `${a.name} — Pono` }, { property: "og:description", content: d }, { property: "og:type", content: "profile" }, { name: "twitter:card", content: "summary_large_image" }] };
  },
  errorComponent: () => <div className="container-pono py-24 text-center">This artist didn't load. Please try again.</div>,
  notFoundComponent: () => <div className="container-pono py-24 text-center"><h1 className="text-3xl font-bold">Artist not found</h1><Link to="/artists" className="mt-4 inline-block text-primary">Browse artists</Link></div>,
  component: ArtistPage,
});

function ArtistPage() {
  const { slug } = Route.useParams();
  const { data: { artist: a, events, videos } } = useSuspenseQuery(q(slug));
  const upcoming = events.filter((e) => new Date(e.ends_at) > new Date());
  return (
    <>
      <section className="relative isolate bg-ink text-ink-foreground">
        {a.cover_url && <img src={a.cover_url} alt="" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-35" />}
        <div className="container-pono flex flex-col items-start gap-6 py-16 sm:flex-row sm:items-end">
          {a.photo_url && <img src={a.photo_url} alt={a.name} className="size-40 rounded-full object-cover ring-4 ring-gold" />}
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-gold">{a.genre}</p>
            <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">{a.name}</h1>
            <p className="mt-2 flex items-center gap-1 opacity-80"><MapPin className="size-4" />{a.city} · Sample artist profile</p>
          </div>
        </div>
      </section>
      <div className="container-pono mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">Biography</h2>
          {a.bio.split("\n\n").map((p, k) => <p key={k} className="mt-4 leading-relaxed">{p}</p>)}
          <h2 className="mt-12 text-2xl font-bold">Upcoming appearances</h2>
          {upcoming.length ? <div className="mt-6 grid gap-6 sm:grid-cols-2">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</div> : <p className="mt-4 text-muted-foreground">No upcoming appearances listed.</p>}
          {videos.length > 0 && (<><h2 className="mt-12 text-2xl font-bold">Videos</h2><div className="mt-6 grid gap-6 sm:grid-cols-2">{videos.map((v) => <VideoCard key={v.id} video={v} />)}</div></>)}
        </div>
        <aside className="h-fit rounded-2xl border border-border bg-card p-6">
          <h2 className="font-bold">Booking</h2>
          <p className="mt-2 text-sm text-muted-foreground">{a.booking_available ? "Available for church services, concerts and festivals." : "Currently not taking new bookings."}</p>
          {a.booking_available && <Link to="/contact" search={{ subject: `Booking inquiry: ${a.name}` }} className="mt-4 block rounded-full bg-primary py-2.5 text-center font-semibold text-primary-foreground">Send booking inquiry</Link>}
          <p className="mt-4 text-xs text-muted-foreground">Social links are not shown because this is a fictional demo artist.</p>
        </aside>
      </div>
    </>
  );
}
