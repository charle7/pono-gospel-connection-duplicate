import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, MapPin } from "lucide-react";
import { getArchiveEvent } from "@/lib/media.functions";
import { MediaGallery } from "@/components/pono/MediaGallery";
import { publicSiteUrl } from "@/lib/site";

const archiveQuery = (slug: string) => queryOptions({ queryKey: ["media-archive", slug], queryFn: () => getArchiveEvent({ data: { slug } }) });

export function formatArchiveDate(date: string | null): string {
  if (!date) return "Date not verified";
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-CA", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });
}

export const Route = createFileRoute("/events/archive/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(archiveQuery(params.slug)),
  head: ({ loaderData }) => {
    const archive = loaderData?.archive;
    if (!archive) return { meta: [{ title: "Event archive — O2 Entertainment" }, { name: "robots", content: "noindex" }] };
    const description = `${archive.title} historical media archive${archive.event_date ? ` — ${formatArchiveDate(archive.event_date)}` : ""}. Original recovered promotional media; no ticket sales.`;
    return {
      meta: [
        { title: `${archive.title} Archive — O2 Entertainment` }, { name: "description", content: description },
        { property: "og:title", content: `${archive.title} Historical Archive — O2 Entertainment` }, { property: "og:description", content: description },
        { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: publicSiteUrl(`/events/archive/${archive.slug}`) }],
    };
  },
  notFoundComponent: () => <div className="container-pono py-24 text-center"><h1 className="text-3xl font-bold">Archive not found</h1><Link to="/events/archive" className="mt-4 inline-block text-primary">Browse archive collections</Link></div>,
  component: ArchiveDetail,
});

function ArchiveDetail() {
  const { slug } = Route.useParams();
  const { data: { archive, media } } = useSuspenseQuery(archiveQuery(slug));
  return (
    <>
      <section className="bg-ink py-14 text-ink-foreground">
        <div className="container-pono">
          <Link to="/events/archive" className="text-sm text-gold">← All archive collections</Link>
          <p className="mt-6 text-sm font-semibold uppercase tracking-[0.2em] text-gold">Historical event · no ticket sales</p>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">{archive.title}</h1>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <span className="flex items-center gap-2"><CalendarDays className="size-4 text-gold" />{formatArchiveDate(archive.event_date)}</span>
            {(archive.venue || archive.city) && <span className="flex items-center gap-2"><MapPin className="size-4 text-gold" />{archive.address || [archive.venue, archive.city, archive.province].filter(Boolean).join(", ")}</span>}
          </div>
          <p className="mt-5 max-w-3xl leading-relaxed opacity-80">{archive.description}</p>
        </div>
      </section>
      <div className="container-pono py-12">
        <h2 className="text-2xl font-bold">Original event media</h2>
        <p className="mt-2 text-sm text-muted-foreground">Only media visibly associated with this historical event is included.</p>
        <div className="mt-6"><MediaGallery items={media} showFilters={false} emptyMessage="No published media is available for this archive." /></div>
      </div>
    </>
  );
}
