import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getMediaLibrary } from "@/lib/media.functions";
import { MediaGallery } from "@/components/pono/MediaGallery";
import { publicSiteUrl } from "@/lib/site";

export const mediaLibraryQuery = queryOptions({ queryKey: ["media-library"], queryFn: () => getMediaLibrary() });

export const Route = createFileRoute("/media")({
  loader: ({ context }) => context.queryClient.ensureQueryData(mediaLibraryQuery),
  head: ({ loaderData }) => {
    const assets = loaderData?.assets ?? [];
    const graph = assets.filter((item) => item.storage_url).slice(0, 30).map((item) => item.media_type === "video" ? {
      "@type": "VideoObject", name: item.title, description: item.description ?? undefined, contentUrl: item.storage_url,
      thumbnailUrl: item.thumbnail_url ?? undefined, uploadDate: item.imported_at, duration: item.duration_seconds ? `PT${item.duration_seconds}S` : undefined,
    } : {
      "@type": "ImageObject", name: item.title, description: item.description ?? undefined, contentUrl: item.storage_url,
      width: item.width ?? undefined, height: item.height ?? undefined,
    });
    const description = "Explore original O2 Entertainment promotional videos, concert posters and archival brand artwork in the media library.";
    return {
      meta: [
        { title: "Media Library & Archive — O2 Entertainment" }, { name: "description", content: description },
        { property: "og:title", content: "O2 Entertainment Media Library & Archive" }, { property: "og:description", content: description },
        { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: publicSiteUrl("/media") }],
      scripts: [{ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "CollectionPage", name: "O2 Entertainment Media Library", description, hasPart: graph }) }],
    };
  },
  component: MediaPage,
});

function MediaPage() {
  const { data } = useSuspenseQuery(mediaLibraryQuery);
  const photos = data.assets.filter((item) => item.media_type === "image").length;
  const videos = data.assets.filter((item) => item.media_type === "video").length;
  return (
    <>
      <section className="bg-ink py-16 text-ink-foreground">
        <div className="container-pono">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">O2 Entertainment · legacy collection</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold sm:text-5xl">Original media, preserved in one place.</h1>
          <p className="mt-4 max-w-2xl text-lg opacity-80">Watch recovered promotional videos and explore original posters and brand artwork. Archival material is clearly separated from upcoming events and demonstration content.</p>
          <div className="mt-8 flex flex-wrap gap-6 text-sm"><span><b className="text-2xl text-gold">{photos}</b> images</span><span><b className="text-2xl text-gold">{videos}</b> videos</span><span><b className="text-2xl text-gold">{data.collections.length}</b> collections</span></div>
        </div>
      </section>
      <div className="container-pono py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary p-4 text-sm">
          <p>Original O2 media is published with confirmed reuse permission. No unverified event or artist associations have been added.</p>
          <Link to="/events/archive" className="shrink-0 font-semibold text-primary">Browse archive collections</Link>
        </div>
        <MediaGallery items={data.assets} />
      </div>
    </>
  );
}
