import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getHome } from "@/lib/pono.functions";
import { CATEGORIES, CITIES } from "@/lib/pono";
import { HeroCarousel } from "@/components/pono/HeroCarousel";
import { EventCard } from "@/components/pono/EventCard";
import { VideoCard } from "@/components/pono/VideoCard";
import { Newsletter } from "@/components/pono/Newsletter";
import { SectionHead } from "@/components/pono/SectionHead";
import { MediaGallery } from "@/components/pono/MediaGallery";

const homeQuery = queryOptions({ queryKey: ["home"], queryFn: () => getHome() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "O2 Entertainment — Gospel Events, Artists & Tickets in Canada" },
      { name: "description", content: "Discover gospel concerts, worship nights and Christian festivals across Canada. Buy tickets, follow artists and watch performances on O2 Entertainment." },
      { property: "og:title", content: "O2 Entertainment — Stage & Story." },
      { property: "og:description", content: "Gospel concerts, worship nights and Christian events across Canada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQuery),
  component: Index,
});

function Index() {
  const { data } = useSuspenseQuery(homeQuery);
  const now = Date.now();
  const upcoming = data.events.filter((e) => new Date(e.ends_at).getTime() > now && e.status !== "cancelled");
  const featured = upcoming.filter((e) => e.featured).slice(0, 8);
  const cityImg = (c: string) => data.events.find((e) => e.city === c)?.poster_url ?? null;
  return (
    <>
      <HeroCarousel slides={data.slides} />

      <section className="container-pono mt-20">
        <SectionHead kicker="Featured" title="Featured events" link={{ to: "/events", label: "View all events" }} />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{featured.map((e) => <EventCard key={e.id} event={e} />)}</div>
      </section>

      <section className="container-pono mt-24">
        <SectionHead kicker="Near you" title="Discover events by city" />
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-9">
          {CITIES.map((c) => (
            <Link key={c} to="/events" search={{ city: c }} className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-ink lg:aspect-[2/3]">
              {cityImg(c) && <img src={cityImg(c)!} alt="" loading="lazy" className="h-full w-full object-cover opacity-70 transition group-hover:scale-105 group-hover:opacity-90" />}
              <div className="absolute inset-0 bg-linear-to-t from-ink to-transparent" />
              <div className="absolute bottom-3 left-3 text-ink-foreground">
                <p className="font-display font-bold">{c}</p>
                <p className="text-xs opacity-75">{upcoming.filter((e) => e.city === c).length} events</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-pono mt-24">
        <SectionHead kicker="Coming up" title="Upcoming events" link={{ to: "/events", label: "Search & filter all events" }} />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{upcoming.filter((e) => !e.featured).slice(0, 4).map((e) => <EventCard key={e.id} event={e} />)}</div>
      </section>

      <section className="mt-24 bg-ink py-20 text-ink-foreground">
        <div className="container-pono">
          <SectionHead kicker="Artists" title="Featured gospel artists" link={{ to: "/artists", label: "Browse the artist directory" }} dark />
          <div className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-6">
            {data.artists.map((a) => (
              <Link key={a.id} to="/artists/$slug" params={{ slug: a.slug }} className="group">
                <div className="aspect-square overflow-hidden rounded-full bg-secondary ring-2 ring-gold/40 transition group-hover:ring-gold">
                  {a.photo_url ? <img src={a.photo_url} alt={a.name} loading="lazy" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center font-display text-4xl font-bold text-primary">{a.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}</div>}
                </div>
                <p className="mt-3 text-center font-semibold">{a.name}</p>
                <p className="text-center text-xs text-gold">{a.genre}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-pono mt-24">
        <SectionHead kicker="Watch" title="Featured Gospel Videos" link={{ to: "/videos", label: "View All Videos" }} />
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{data.videos.map((v) => <VideoCard key={v.id} video={v} large />)}</div>
      </section>

      {data.media.length > 0 && <section className="container-pono mt-24">
        <SectionHead kicker="From the archive" title="Original O2 media" link={{ to: "/media", label: "Open media library" }} />
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">Recovered promotional posters and videos, preserved as archival material rather than upcoming events.</p>
        <div className="mt-6"><MediaGallery items={data.media} showFilters={false} /></div>
      </section>}

      <section className="container-pono mt-24">
        <SectionHead kicker="Browse" title="Event categories" />
        <div className="mt-8 flex flex-wrap gap-3">
          {CATEGORIES.map((c) => (
            <Link key={c} to="/events" search={{ category: c }} className="rounded-full border border-border bg-card px-5 py-2.5 text-sm font-medium hover:border-primary hover:text-primary">{c}</Link>
          ))}
        </div>
      </section>

      <section className="container-pono mt-24">
        <SectionHead kicker="Sponsored" title="Partners & sponsors" link={{ to: "/advertise", label: "Advertise with O2 Entertainment" }} />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {data.sponsors.filter((s) => s.tier === "premier").slice(0, 2).map((s, k) => (
            <div key={s.id} className={`flex min-h-40 flex-col justify-between rounded-2xl p-6 ${k ? "bg-primary text-primary-foreground" : "bg-gold text-accent-foreground"}`}>
              <span className="text-xs font-semibold uppercase tracking-widest opacity-70">Sponsored · demo</span>
              <div><p className="font-display text-2xl font-bold">{s.name}</p><p className="opacity-85">{s.tagline}</p></div>
            </div>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {data.sponsors.map((s) => (
            <div key={s.id} className="grid h-20 place-items-center rounded-xl border border-border bg-card px-3 text-center">
              <span className="font-display text-sm font-bold leading-tight">{s.name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="container-pono mt-24">
        <div className="grid items-center gap-8 overflow-hidden rounded-3xl bg-ink p-10 text-ink-foreground md:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-gold">For organizers</p>
            <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Churches, artists, ministries and promoters: list your event on O2 Entertainment.</h2>
            <p className="mt-3 max-w-2xl opacity-80">Reach gospel audiences in nine Canadian cities, sell tickets and fill every seat.</p>
          </div>
          <Link to="/submit-event" className="rounded-full bg-gold px-6 py-3 text-center font-semibold text-accent-foreground">Submit Your Event</Link>
        </div>
      </section>

      <Newsletter />
    </>
  );
}
