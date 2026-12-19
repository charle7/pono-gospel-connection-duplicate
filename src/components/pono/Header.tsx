import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, Search, X } from "lucide-react";
import { useState } from "react";
import { CITIES } from "@/lib/pono";
import { Logo } from "./Logo";
import { useAuth } from "@/hooks/use-auth";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/events", label: "Events" },
  { to: "/event-tickets", label: "Event Tickets" },
  { to: "/artists", label: "Artists" },
  { to: "/videos", label: "Videos" },
  { to: "/media", label: "Media" },
  { to: "/submit-event", label: "Submit an Event" },
  { to: "/advertise", label: "Advertise" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact" },
] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const { user, isAdmin, isOrganizer } = useAuth();
  const go = (search: { q?: string; city?: string }) => { setOpen(false); navigate({ to: "/events", search }); };
  return (
    <header className="sticky top-0 z-40 bg-ink text-ink-foreground">
      <div className="border-b border-sidebar-border bg-ink-2 text-xs">
        <div className="container-pono flex items-center justify-between gap-3 py-1.5">
          <p className="truncate opacity-80">Demo preview: events and sponsors are samples; artist videos are real YouTube uploads.</p>
          <div className="flex shrink-0 items-center gap-3">
          {user && <Link to="/account" className="opacity-80 hover:opacity-100">Account</Link>}
          {isOrganizer && <Link to="/organizer" className="opacity-80 hover:opacity-100">Organizer</Link>}
          {isAdmin && <Link to="/admin" className="text-gold">Admin</Link>}
          <label className="flex shrink-0 items-center gap-2">
            <span className="opacity-70">City</span>
            <select aria-label="Choose your city" className="rounded bg-ink px-2 py-0.5" defaultValue="" onChange={(e) => go(e.target.value ? { city: e.target.value } : {})}>
              <option value="">All cities</option>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          </div>
        </div>
      </div>
      <div className="container-pono flex h-16 items-center gap-4">
        <Link to="/" aria-label="O2 Entertainment home"><Logo /></Link>
        <nav className="ml-2 hidden items-center xl:flex">
          {NAV.slice(1).map((n) => (
            <Link key={n.to} to={n.to} className="rounded-md px-2 py-2 text-sm whitespace-nowrap opacity-80 hover:opacity-100" activeProps={{ className: "text-gold opacity-100" }}>{n.label}</Link>
          ))}
        </nav>
        <form className="ml-auto hidden md:block xl:hidden 2xl:block" onSubmit={(e) => { e.preventDefault(); go(q ? { q } : {}); }}>
          <label className="flex items-center gap-2 rounded-full bg-ink-2 px-3 py-1.5">
            <Search className="size-4 opacity-60" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events" aria-label="Search events" className="w-36 bg-transparent text-sm outline-hidden placeholder:opacity-60" />
          </label>
        </form>
        <Link to="/events" className="ml-auto hidden shrink-0 rounded-full bg-gold px-4 py-2 text-sm font-semibold whitespace-nowrap text-accent-foreground sm:inline-flex md:ml-0 xl:ml-auto 2xl:ml-0">Explore Events</Link>
        {user ? (
          <Link to="/my-tickets" className="hidden shrink-0 text-sm font-semibold whitespace-nowrap sm:inline">My Tickets</Link>
        ) : (
          <Link to="/auth" className="hidden shrink-0 text-sm font-semibold whitespace-nowrap sm:inline">Sign in</Link>
        )}
        <button className="ml-auto xl:hidden sm:ml-0" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
      {open && (
        <nav className="container-pono grid gap-1 pb-4 xl:hidden">
          <form onSubmit={(e) => { e.preventDefault(); go(q ? { q } : {}); }} className="mb-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events" aria-label="Search events (mobile)" className="w-full rounded-lg bg-ink-2 px-3 py-2 text-sm" />
          </form>
          {NAV.map((n) => <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-md px-2 py-2 hover:bg-ink-2">{n.label}</Link>)}
          {user ? (
            <>
              <Link to="/my-tickets" onClick={() => setOpen(false)} className="rounded-md px-2 py-2 text-gold">My Tickets</Link>
              <Link to="/account" onClick={() => setOpen(false)} className="rounded-md px-2 py-2">My account</Link>
            </>
          ) : <Link to="/auth" onClick={() => setOpen(false)} className="rounded-md px-2 py-2 text-gold">Sign in</Link>}
        </nav>
      )}
    </header>
  );
}
