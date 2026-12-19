import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Archive, ArrowRight } from "lucide-react";
import { mediaLibraryQuery } from "../../media";
import { publicSiteUrl } from "@/lib/site";

export const Route = createFileRoute("/events/archive/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(mediaLibraryQuery),
  head: () => {
    const description = "Browse verified O2 Entertainment archival collections and original promotional media, kept separate from upcoming events and ticket sales.";
    return {
      meta: [
        { title: "Event Media Archives — O2 Entertainment" }, { name: "description", content: description },
        { property: "og:title", content: "O2 Entertainment Event Media Archives" }, { property: "og:description", content: description },
        { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: publicSiteUrl("/events/archive") }],
    };
  },
  component: EventArchive,
});

function EventArchive() {
  const { data } = useSuspenseQuery(mediaLibraryQuery);
  return (
    <div className="container-pono py-12">
      <div className="max-w-3xl">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-primary"><Archive className="size-4" />Historical media archive</p>
        <h1 className="mt-3 text-4xl font-extrabold">Archival collections, not upcoming events.</h1>
        <p className="mt-4 text-lg text-muted-foreground">These collections preserve original O2 Entertainment promotional material. Dates and places appear only when readable in recovered originals; collections without verified details remain media-only.</p>
      </div>
      {data.archiveEvents.length > 0 && <section className="mt-10">
        <h2 className="text-2xl font-bold">Verified past events</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">{data.archiveEvents.map((archive) => (
          <Link key={archive.id} to="/events/archive/$slug" params={{ slug: archive.slug }} className="group rounded-2xl border border-border bg-card p-6 shadow-card hover:border-primary">
            <p className="text-sm font-semibold text-primary">{archive.event_date ? new Date(`${archive.event_date}T12:00:00Z`).toLocaleDateString("en-CA", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }) : "Date not verified"}</p>
            <h3 className="mt-2 text-2xl font-bold group-hover:text-primary">{archive.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{[archive.address, archive.city, archive.province].filter(Boolean).join(", ") || "Venue not verified"}</p>
            <p className="mt-4 text-sm font-semibold text-primary">View original media<ArrowRight className="ml-1 inline size-4" /></p>
          </Link>
        ))}</div>
      </section>}
      <h2 className="mt-12 text-2xl font-bold">Media collections</h2>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        {data.collections.map((collection) => (
          <article key={collection.id} className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">{collection.collection_type}</p>
            <h2 className="mt-2 text-2xl font-bold">{collection.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{collection.description}</p>
            <p className="mt-4 text-sm font-semibold">{collection.media_count} published item{collection.media_count === 1 ? "" : "s"}</p>
          </article>
        ))}
      </div>
      <div className="mt-10 rounded-2xl bg-secondary p-6">
        <h2 className="text-xl font-bold">Looking for current concerts?</h2>
        <p className="mt-2 text-sm text-muted-foreground">Upcoming and demonstration events remain on the main events page. Archive materials never offer ticket purchasing.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/media" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Open media library<ArrowRight className="size-4" /></Link>
          <Link to="/events" className="rounded-full border border-border bg-card px-5 py-2.5 text-sm font-semibold">Browse events</Link>
        </div>
      </div>
    </div>
  );
}
