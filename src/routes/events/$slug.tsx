import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { CalendarDays, MapPin, Share2, CalendarPlus, Accessibility, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { getEvent } from "@/lib/pono.functions";
import { publicSiteUrl } from "@/lib/site";
import { availability, canBuy, hasSnappyTicketing, formatDate, formatPrice, formatTime, fromPrice } from "@/lib/pono";
import { StatusBadge } from "@/components/pono/StatusBadge";
import { EventCard } from "@/components/pono/EventCard";
import { SnappyCheckoutPanel } from "@/components/pono/SnappyCheckoutPanel";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { MediaGallery } from "@/components/pono/MediaGallery";

const eventQuery = (slug: string) => queryOptions({ queryKey: ["event", slug], queryFn: () => getEvent({ data: { slug } }) });

export const Route = createFileRoute("/events/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(eventQuery(params.slug)),
  head: ({ loaderData }) => {
    const e = loaderData?.event;
    if (!e) return { meta: [{ title: "Event — O2 Entertainment" }, { name: "robots", content: "noindex" }] };
    const d = `${e.tagline ? `${e.tagline}. ` : ""}${formatDate(e.starts_at)} at ${[e.venue, e.city].filter(Boolean).join(", ")}. ${fromPrice(e)}.`;
    const image = e.poster_url?.startsWith("https://") ? [{ property: "og:image", content: e.poster_url }, { name: "twitter:image", content: e.poster_url }] : [];
    return { meta: [
      { title: `${e.title} — ${e.city} | O2 Entertainment` }, { name: "description", content: d },
      { property: "og:title", content: `${e.title} — O2 Entertainment` }, { property: "og:description", content: d },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, ...image,
    ] };
  },
  errorComponent: () => <div className="container-pono py-24 text-center">This event didn't load. Please try again.</div>,
  notFoundComponent: () => <div className="container-pono py-24 text-center"><h1 className="text-3xl font-bold">Event not found</h1><Link to="/events" className="mt-4 inline-block text-primary">Browse all events</Link></div>,
  component: EventPage,
});

function gcal(e: { title: string; starts_at: string; ends_at: string; venue: string; city: string }) {
  const f = (s: string) => new Date(s).toISOString().replace(/[-:]|\.\d{3}/g, "");
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${f(e.starts_at)}/${f(e.ends_at)}&location=${encodeURIComponent(`${e.venue}, ${e.city}`)}`;
}

function EventPage() {
  const { slug } = Route.useParams();
  const { data: { event: e, related, media } } = useSuspenseQuery(eventQuery(slug));
  const a = availability(e);
  const [qty, setQty] = useState<Record<string, number>>({});
  const tickets = [...e.ticket_types].sort((x, y) => x.sort_order - y.sort_order);
  const total = tickets.reduce((s, t) => s + (qty[t.id] ?? 0) * t.price_cents, 0);
  const count = Object.values(qty).reduce((s, n) => s + n, 0);
  const snappy = hasSnappyTicketing(e);
  const currency = tickets[0]?.currency ?? "CAD";
  const pageUrl = publicSiteUrl(`/events/${e.slug}`);
  const ticketUrl = `${pageUrl}#tickets`;
  const share = async () => {
    if (navigator.share) await navigator.share({ title: e.title, url: pageUrl }).catch(() => undefined);
    else { await navigator.clipboard.writeText(pageUrl); toast.success("Event link copied"); }
  };
  return (
    <>
      <section className="relative isolate bg-ink text-ink-foreground">
        {e.banner_url && <img src={e.banner_url} alt="" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40" />}
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink to-ink/40" />
        <div className="container-pono grid gap-8 py-14 md:grid-cols-[280px_minmax(0,1fr)]">
          {e.poster_url && <img src={e.poster_url} alt={`${e.title} poster`} className="aspect-[4/5] w-full max-w-xs rounded-2xl object-cover shadow-card" />}
          <div className="self-end">
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={a} /><span className="text-sm text-gold">{e.category}</span>{!snappy && <span className="rounded-full bg-ink-foreground/15 px-2.5 py-0.5 text-xs">Sample event</span>}</div>
            <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">{e.title}</h1>
            <p className="mt-2 text-lg opacity-85">{e.tagline}</p>
            <div className="mt-6 grid gap-2 text-sm sm:grid-cols-2">
              <p className="flex items-center gap-2"><CalendarDays className="size-4 text-gold" />{formatDate(e.starts_at, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} · {formatTime(e.starts_at)}–{formatTime(e.ends_at)}</p>
              <p className="flex items-center gap-2"><MapPin className="size-4 text-gold" />{[e.venue, e.address].filter(Boolean).join(", ")}</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.venue + " " + e.city)}`} target="_blank" rel="noreferrer" className="rounded-full border border-ink-foreground/30 px-4 py-2">Map</a>
              <a href={gcal(e)} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full border border-ink-foreground/30 px-4 py-2"><CalendarPlus className="size-4" />Add to calendar</a>
              <button onClick={share} className="flex items-center gap-1 rounded-full border border-ink-foreground/30 px-4 py-2"><Share2 className="size-4" />Share</button>
            </div>
          </div>
        </div>
      </section>

      <div className="container-pono mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-12">
          {e.description && <section><h2 className="text-2xl font-bold">About this event</h2>{e.description.split("\n\n").map((p, k) => <p key={k} className="mt-4 leading-relaxed">{p}</p>)}</section>}
          {e.event_artists.length > 0 && <section>
            <h2 className="text-2xl font-bold">Artist lineup</h2>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {e.event_artists.flatMap((l) => (l.artists ? [l.artists] : [])).map((ar) => (
                <Link key={ar.id} to="/artists/$slug" params={{ slug: ar.slug }} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 hover:border-primary">
                  {ar.photo_url && <img src={ar.photo_url} alt="" loading="lazy" className="size-12 rounded-full object-cover" />}
                  <div className="min-w-0"><p className="truncate font-semibold">{ar.name}</p><p className="truncate text-xs text-muted-foreground">{ar.genre}</p></div>
                </Link>
              ))}
            </div>
          </section>}
          {media.length > 0 && <section>
            <h2 className="text-2xl font-bold">Event media</h2>
            <p className="mt-2 text-sm text-muted-foreground">Verified posters, photographs and videos associated with this event.</p>
            <div className="mt-5"><MediaGallery items={media} showFilters={false} /></div>
          </section>}
          {e.schedule.length > 0 && <section>
            <h2 className="text-2xl font-bold">Schedule</h2>
            <ol className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">
              {e.schedule.map((s, k) => <li key={k} className="grid grid-cols-[120px_minmax(0,1fr)] gap-4 p-4 text-sm"><span className="font-semibold text-primary">{s.time}</span><span>{s.item}</span></li>)}
            </ol>
          </section>}
          <section className="grid gap-4 sm:grid-cols-2">
            {e.accessibility && <div className="rounded-xl bg-secondary p-5"><h3 className="flex items-center gap-2 font-semibold"><Accessibility className="size-4" />Accessibility</h3><p className="mt-2 text-sm">{e.accessibility}</p></div>}
            <div className="rounded-xl bg-secondary p-5"><h3 className="flex items-center gap-2 font-semibold"><Users className="size-4" />Age & refunds</h3><p className="mt-2 text-sm">{e.age_restriction}. {e.refund_policy || (snappy ? "Refunds are handled by SnappyStub." : "")}</p></div>
          </section>
          {e.faqs.length > 0 && <section>
            <h2 className="text-2xl font-bold">Frequently asked questions</h2>
            <Accordion type="single" collapsible className="mt-4">
              {e.faqs.map((f, k) => <AccordionItem key={k} value={String(k)}><AccordionTrigger>{f.q}</AccordionTrigger><AccordionContent>{f.a}</AccordionContent></AccordionItem>)}
            </Accordion>
          </section>}
          {e.organizers && (
            <section className="rounded-2xl border border-border bg-card p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">Organizer</p>
              <h3 className="mt-1 text-xl font-bold">{e.organizers.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{e.organizers.description}</p>
              <Link to="/contact" search={{ subject: `Question about ${e.title}` }} className="mt-4 inline-block text-sm font-semibold text-primary">Contact organizer</Link>
            </section>
          )}
        </div>

        <aside id="tickets" className="h-fit scroll-mt-28 rounded-2xl border border-border bg-card p-6 shadow-card lg:sticky lg:top-28">
          <h2 id="buy-tickets" className="scroll-mt-28 text-xl font-bold">Tickets</h2>
          <div className="mt-4 space-y-3">
            {tickets.map((t) => {
              const left = Math.max(t.quantity - t.sold, 0);
              const ended = t.sales_end_at ? new Date(t.sales_end_at) < new Date() : false;
              const off = !snappy || left === 0 || ended || !canBuy(a);
              return (
                <div key={t.id} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border p-3 ${off ? "opacity-60" : ""}`}>
                  <div className="min-w-0">
                    <p className="font-semibold">{t.name}</p>
                    <p className="text-sm">{formatPrice(t.price_cents)}{t.price_cents ? ` ${t.currency ?? "CAD"}` : ""}{snappy && t.price_cents ? " + fees" : ""}</p>
                    <p className="text-xs text-muted-foreground">{left === 0 ? "Sold out" : ended ? "Sales ended" : left < 20 ? `Only ${left} left` : `${left} available`}</p>
                  </div>
                  <select aria-label={`Quantity for ${t.name}`} disabled={off} value={qty[t.id] ?? 0} onChange={(ev) => setQty({ ...qty, [t.id]: Number(ev.target.value) })} className="rounded-lg border border-input bg-background px-2 py-1">
                    {Array.from({ length: Math.min(left, 10) + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex justify-between border-t border-border pt-4 font-semibold"><span>Total</span><span>{count ? `${formatPrice(total)}${total ? ` ${currency}` : ""}` : "$0"}</span></div>
          {snappy
            ? <SnappyCheckoutPanel eventId={e.id} slug={e.slug} availability={a} qty={qty} total={total} count={count} currency={currency} onDone={() => setQty({})} />
            : <p role="status" className="mt-4 rounded-xl bg-muted p-4 text-sm">Tickets are sold only through SnappyStub. Ticket sales for this event are not connected yet.</p>}
          <div className="mt-6 flex items-center gap-4 rounded-xl bg-muted p-3" data-ticket-url={ticketUrl}>
            <QRCodeSVG value={ticketUrl} size={72} aria-label="QR code for this event page" />
            <p className="text-xs text-muted-foreground">Scan to open this event's ticket page on your phone.</p>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="container-pono mt-20">
          <h2 className="text-2xl font-bold">Related events</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{related.map((r) => <EventCard key={r.id} event={r} />)}</div>
        </section>
      )}
      {snappy && canBuy(a) && <a href="#tickets" className="fixed inset-x-4 bottom-4 z-30 rounded-full bg-gold py-3 text-center font-semibold text-accent-foreground shadow-card lg:hidden">Buy Tickets · {fromPrice(e)}</a>}
    </>
  );
}
