import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { formatDate, formatTime, fromPrice, hasSnappyTicketing, type HeroSlide } from "@/lib/pono";
import { publicSiteUrl } from "@/lib/site";

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const items = slides.filter((s) => s.events);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const touch = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);
  useEffect(() => {
    if (!playing || items.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % items.length), 7000);
    return () => clearInterval(t);
  }, [playing, items.length]);
  if (!items.length) return null;
  const go = (d: number) => setI((n) => (n + d + items.length) % items.length);
  const cur = items[i]!;
  const ev = cur.events!;
  const ticketUrl = publicSiteUrl(`/events/${ev.slug}#tickets`);
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured events"
      className="relative isolate overflow-hidden bg-ink text-ink-foreground"
      onTouchStart={(e) => (touch.current = e.touches[0]?.clientX ?? 0)}
      onTouchEnd={(e) => { const dx = (e.changedTouches[0]?.clientX ?? 0) - touch.current; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }}
    >
      {items.map((s, k) => (
        <img key={s.id} src={s.image_url} alt="" fetchPriority={k === 0 ? "high" : "low"} loading={k === 0 ? "eager" : "lazy"}
          className={`absolute inset-0 -z-10 h-full w-full object-cover transition-opacity duration-1000 ${k === i ? "opacity-100" : "opacity-0"}`} />
      ))}
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-ink via-ink/75 to-ink/10" />
      <div className="container-pono grid min-h-[560px] items-center gap-8 py-16 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="max-w-2xl" aria-live="polite">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">{ev.category} · {ev.city}</p>
          <h1 className="mt-3 text-4xl font-extrabold leading-[1.05] sm:text-6xl">{ev.title}</h1>
          <p className="mt-4 line-clamp-3 text-lg opacity-85">{ev.description.split("\n")[0]}</p>
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div><dt className="opacity-60">Date</dt><dd className="font-semibold">{formatDate(ev.starts_at)} · {formatTime(ev.starts_at)}</dd></div>
            <div><dt className="opacity-60">Venue</dt><dd className="font-semibold">{ev.venue}</dd></div>
            <div><dt className="opacity-60">Tickets</dt><dd className="font-semibold text-gold">{fromPrice(ev)}</dd></div>
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/events/$slug" params={{ slug: ev.slug }} hash="tickets" className="rounded-full bg-gold px-6 py-3 font-semibold text-accent-foreground hover:opacity-90">{hasSnappyTicketing(ev) ? "Buy Tickets" : "View Event"}</Link>
            <Link to="/events/$slug" params={{ slug: ev.slug }} className="rounded-full border border-ink-foreground/40 px-6 py-3 font-semibold hover:bg-ink-foreground/10">Learn More</Link>
          </div>
        </div>
        <div className="hidden rounded-2xl bg-card p-4 text-card-foreground lg:block" data-ticket-url={ticketUrl}>
          <QRCodeSVG value={ticketUrl} size={132} aria-label={`QR code for ${ev.title} tickets`} />
          <p className="mt-2 text-center text-xs font-medium">Scan for tickets</p>
        </div>
      </div>
      <div className="container-pono absolute inset-x-0 bottom-6 flex items-center gap-3">
        <button onClick={() => go(-1)} aria-label="Previous slide" className="rounded-full bg-ink/60 p-2"><ChevronLeft className="size-5" /></button>
        <button onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause slideshow" : "Play slideshow"} className="rounded-full bg-ink/60 p-2">{playing ? <Pause className="size-5" /> : <Play className="size-5" />}</button>
        <button onClick={() => go(1)} aria-label="Next slide" className="rounded-full bg-ink/60 p-2"><ChevronRight className="size-5" /></button>
        <div className="ml-2 flex gap-2">
          {items.map((s, k) => (
            <button key={s.id} onClick={() => setI(k)} aria-label={`Go to slide ${k + 1}`} aria-current={k === i} className={`h-1.5 rounded-full transition-all ${k === i ? "w-8 bg-gold" : "w-4 bg-ink-foreground/40"}`} />
          ))}
        </div>
      </div>
    </section>
  );
}
