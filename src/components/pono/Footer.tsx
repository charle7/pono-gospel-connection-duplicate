import { Link } from "@tanstack/react-router";
import { CATEGORIES } from "@/lib/pono";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-24 bg-ink text-ink-foreground">
      <div className="container-pono grid gap-10 py-14 md:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-4 text-sm opacity-75">Stage & Story. Your destination for gospel music, Christian events and unforgettable live worship across Canada.</p>
        </div>
        <div>
          <h4 className="font-semibold text-gold">Explore</h4>
          <ul className="mt-3 space-y-2 text-sm opacity-80">
            <li><Link to="/events">All events</Link></li>
            <li><Link to="/event-tickets">Event tickets</Link></li>
            <li><Link to="/artists">Gospel artists</Link></li>
            <li><Link to="/videos">Videos</Link></li>
            <li><Link to="/media">Media library</Link></li>
            <li><Link to="/events/archive">Event archives</Link></li>
            <li><Link to="/about">About O2 Entertainment</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-gold">Categories</h4>
          <ul className="mt-3 space-y-2 text-sm opacity-80">
            {CATEGORIES.slice(0, 6).map((c) => <li key={c}><Link to="/events" search={{ category: c }}>{c}</Link></li>)}
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-gold">Organizers & support</h4>
          <ul className="mt-3 space-y-2 text-sm opacity-80">
            <li><Link to="/submit-event">Submit an event</Link></li>
            <li><Link to="/advertise">Advertise with O2 Entertainment</Link></li>
            <li><Link to="/contact">Customer support</Link></li>
            <li><Link to="/legal/$page" params={{ page: "privacy" }}>Privacy policy</Link></li>
            <li><Link to="/legal/$page" params={{ page: "terms" }}>Terms of service</Link></li>
            <li><Link to="/legal/$page" params={{ page: "refunds" }}>Refund policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-sidebar-border py-5 text-center text-xs opacity-60">© {new Date().getFullYear()} O2 Entertainment. Demonstration website: sample content only.</div>
    </footer>
  );
}
