import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin } from "lucide-react";
import { availability, canBuy, hasSnappyTicketing, formatDate, fromPrice, type EventSummary } from "@/lib/pono";
import { StatusBadge } from "./StatusBadge";

export function EventCard({ event }: { event: EventSummary }) {
  const a = availability(event);
  const sells = hasSnappyTicketing(event) && canBuy(a);
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border transition hover:-translate-y-1">
      <Link to="/events/$slug" params={{ slug: event.slug }} className="relative block aspect-[4/5] overflow-hidden bg-ink">
        {event.poster_url && (
          <img src={event.poster_url} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/30 to-transparent" />
        <div className="absolute left-3 top-3 flex gap-2"><StatusBadge status={a} /></div>
        <div className="absolute inset-x-0 bottom-0 p-4 text-ink-foreground">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">{event.category}</p>
          <h3 className="mt-1 text-xl font-bold leading-tight">{event.title}</h3>
          <p className="mt-1 text-sm opacity-85">{event.tagline}</p>
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4 text-sm">
        <p className="flex items-center gap-2"><CalendarDays className="size-4 shrink-0 text-primary" />{formatDate(event.starts_at)}</p>
        <p className="flex min-w-0 items-center gap-2"><MapPin className="size-4 shrink-0 text-primary" /><span className="truncate">{event.venue}, {event.city}</span></p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="font-semibold">{fromPrice(event)}</span>
          <Link to="/events/$slug" params={{ slug: event.slug }} className={`rounded-full px-4 py-2 text-xs font-semibold ${sells ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-muted text-muted-foreground"}`}>
            {sells ? (a === "Free Registration" ? "Register" : "Buy Tickets") : "View Event"}
          </Link>
        </div>
      </div>
    </article>
  );
}
