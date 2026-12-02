import { Link, useNavigate } from "@tanstack/react-router";
import { CalendarDays, LayoutGrid, List } from "lucide-react";
import { availability, canBuy, CATEGORIES, CITIES, formatDate, fromPrice, minPrice, type EventSummary } from "@/lib/pono";
import { EventCard } from "./EventCard";
import { StatusBadge } from "./StatusBadge";

export type EventSearch = { q: string; city: string; province: string; category: string; from: string; to: string; maxPrice: number; free: boolean; featured: boolean; available: boolean; sort: string; view: string; month: string };

export function filterEvents(events: EventSummary[], s: EventSearch) {
  const q = s.q.toLowerCase();
  let list = events.filter((e) =>
    (!q || `${e.title} ${e.tagline} ${e.venue} ${e.city} ${e.category}`.toLowerCase().includes(q)) &&
    (!s.city || e.city === s.city) && (!s.province || e.province === s.province) && (!s.category || e.category === s.category) &&
    (!s.from || e.starts_at >= s.from) && (!s.to || e.starts_at <= s.to + "T23:59:59") &&
    (!s.maxPrice || minPrice(e) <= s.maxPrice * 100) && (!s.free || minPrice(e) === 0) && (!s.featured || e.featured) &&
    (!s.available || canBuy(availability(e))));
  list = [...list].sort((a, b) => s.sort === "price" ? minPrice(a) - minPrice(b) : s.sort === "popular" ? b.popularity - a.popularity : a.starts_at.localeCompare(b.starts_at));
  return list;
}

export function EventExplorer({ events, search, title, path }: { events: EventSummary[]; search: EventSearch; title: string; path: "/events" | "/event-tickets" }) {
  const navigate = useNavigate({ from: path });
  const set = (patch: Partial<EventSearch>) => navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true });
  const list = filterEvents(events, search);
  const input = "w-full rounded-lg border border-input bg-card px-3 py-2 text-sm";
  return (
    <div className="container-pono py-12">
      <h1 className="text-4xl font-extrabold">{title}</h1>
      <p className="mt-2 text-muted-foreground">{list.length} of {events.length} sample events</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="grid content-start gap-3 rounded-2xl border border-border bg-card p-5">
          <input className={input} placeholder="Keyword" aria-label="Keyword" defaultValue={search.q} onChange={(e) => set({ q: e.target.value })} />
          <select className={input} aria-label="City" value={search.city} onChange={(e) => set({ city: e.target.value })}><option value="">All cities</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
          <select className={input} aria-label="Province" value={search.province} onChange={(e) => set({ province: e.target.value })}><option value="">All provinces</option>{["ON", "QC", "AB", "BC", "MB"].map((c) => <option key={c}>{c}</option>)}</select>
          <select className={input} aria-label="Category" value={search.category} onChange={(e) => set({ category: e.target.value })}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <label className="text-xs font-medium">From<input type="date" className={input} value={search.from} onChange={(e) => set({ from: e.target.value })} /></label>
          <label className="text-xs font-medium">To<input type="date" className={input} value={search.to} onChange={(e) => set({ to: e.target.value })} /></label>
          <label className="text-xs font-medium">Max starting price: {search.maxPrice ? `$${search.maxPrice}` : "any"}<input type="range" min={0} max={120} step={5} value={search.maxPrice} onChange={(e) => set({ maxPrice: Number(e.target.value) })} className="w-full accent-primary" /></label>
          {(["free", "featured", "available"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={search[k]} onChange={(e) => set({ [k]: e.target.checked })} />{{ free: "Free events only", featured: "Featured only", available: "Tickets available" }[k]}</label>
          ))}
          <button className="text-left text-sm font-semibold text-primary" onClick={() => navigate({ search: {}, replace: true })}>Clear filters</button>
        </aside>
        <div className="min-w-0">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <select aria-label="Sort" className="rounded-lg border border-input bg-card px-3 py-2 text-sm" value={search.sort} onChange={(e) => set({ sort: e.target.value })}>
              <option value="date">Sort by date</option><option value="popular">Sort by popularity</option><option value="price">Sort by price</option>
            </select>
            <div className="ml-auto flex rounded-lg border border-input bg-card p-1">
              {([["grid", LayoutGrid], ["list", List], ["calendar", CalendarDays]] as const).map(([v, I]) => (
                <button key={v} aria-label={`${v} view`} aria-pressed={search.view === v} onClick={() => set({ view: v })} className={`rounded-md p-2 ${search.view === v ? "bg-primary text-primary-foreground" : ""}`}><I className="size-4" /></button>
              ))}
            </div>
          </div>
          {list.length === 0 && <p className="rounded-xl bg-muted p-8 text-center">No events match these filters.</p>}
          {search.view === "list" ? (
            <ul className="grid gap-3">{list.map((e) => (
              <li key={e.id}><Link to="/events/$slug" params={{ slug: e.slug }} className="grid grid-cols-[80px_minmax(0,1fr)] gap-4 rounded-xl border border-border bg-card p-3 hover:border-primary sm:grid-cols-[80px_minmax(0,1fr)_auto]">
                {e.poster_url ? <img src={e.poster_url} alt="" loading="lazy" className="aspect-[4/5] w-20 rounded-lg object-cover" /> : <span />}
                <div className="min-w-0"><p className="text-xs text-primary">{formatDate(e.starts_at)} · {e.city}</p><p className="truncate font-semibold">{e.title}</p><p className="truncate text-sm text-muted-foreground">{e.venue}</p></div>
                <div className="col-span-2 flex items-center gap-3 sm:col-span-1 sm:flex-col sm:items-end"><StatusBadge status={availability(e)} /><span className="text-sm font-semibold">{fromPrice(e)}</span></div>
              </Link></li>))}</ul>
          ) : search.view === "calendar" ? (
            <Calendar events={list} month={search.month} onMonth={(m) => set({ month: m })} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{list.map((e) => <EventCard key={e.id} event={e} />)}</div>
          )}
        </div>
      </div>
    </div>
  );
}

function Calendar({ events, month, onMonth }: { events: EventSummary[]; month: string; onMonth: (m: string) => void }) {
  const base = month ? new Date(month + "-01T12:00:00") : new Date();
  const y = base.getFullYear(), m = base.getMonth();
  const first = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const cells = Array.from({ length: first + days }, (_, k) => (k < first ? null : k - first + 1));
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-4 flex items-center justify-between">
        <button className="rounded-md px-3 py-1 text-sm hover:bg-muted" onClick={() => onMonth(key(new Date(y, m - 1, 1)))}>← Previous</button>
        <h2 className="font-semibold">{base.toLocaleDateString("en-CA", { month: "long", year: "numeric" })}</h2>
        <button className="rounded-md px-3 py-1 text-sm hover:bg-muted" onClick={() => onMonth(key(new Date(y, m + 1, 1)))}>Next →</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-xs">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} className="p-1 text-center font-semibold text-muted-foreground">{d}</div>)}
        {cells.map((d, k) => {
          const evs = d ? events.filter((e) => { const s = new Date(e.starts_at); return s.getFullYear() === y && s.getMonth() === m && s.getDate() === d; }) : [];
          return (
            <div key={k} className={`min-h-20 rounded-md p-1 ${d ? "bg-muted/50" : ""}`}>
              {d && <span className="text-muted-foreground">{d}</span>}
              {evs.map((e) => <Link key={e.id} to="/events/$slug" params={{ slug: e.slug }} className="mt-1 block truncate rounded bg-primary px-1 py-0.5 text-primary-foreground">{e.title}</Link>)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
