export type TicketType = { id: string; name: string; price_cents: number; quantity: number; sold: number; sales_end_at: string | null; sort_order: number; currency?: string };
export type EventSummary = {
  id: string; slug: string; title: string; tagline: string; category: string; city: string; province: string; venue: string;
  starts_at: string; ends_at: string; poster_url: string | null; banner_url: string | null; capacity: number; status: string;
  featured: boolean; popularity: number; ticket_types: TicketType[];
  /** Older "builtin" rows remain readable, but only synced SnappyStub events can sell tickets. */
  ticketing_provider?: string; snappystub_url?: string | null;
};
export type EventDetail = EventSummary & {
  description: string; address: string; age_restriction: string; accessibility: string; refund_policy: string;
  schedule: { time: string; item: string }[]; faqs: { q: string; a: string }[]; video_url: string | null;
  organizers: { name: string; description: string; city: string; email: string } | null;
  event_artists: { artists: { id: string; slug: string; name: string; genre: string; photo_url: string | null } | null }[];
};
export type Artist = { id: string; slug: string; name: string; genre: string; city: string; bio: string; photo_url: string | null; cover_url: string | null; booking_available: boolean; featured: boolean; photo_source_url?: string | null; photo_attribution?: string | null; photo_license?: string | null; publication_status?: string };
export type Video = { id: string; title: string; description: string; category: string; duration: string; thumbnail_url: string | null; video_url: string | null; artist_id: string | null; featured?: boolean; published?: boolean; sort_order?: number; youtube_video_id?: string | null; youtube_embed_url?: string | null; verification_status?: string; last_verified_at?: string | null; last_checked_at?: string | null; last_playback_error?: string | null; artists?: { name: string; slug: string; genre?: string } | null };
export type Sponsor = { id: string; name: string; industry: string; tagline: string; tier: string };
export type HeroSlide = { id: string; image_url: string; video_url: string | null; events: (EventSummary & { description: string }) | null };

export const CITIES = ["Ottawa", "Toronto", "Mississauga", "Brampton", "Montreal", "Calgary", "Edmonton", "Vancouver", "Winnipeg"];
export const CATEGORIES = ["Gospel Concerts", "Worship Nights", "Gospel Festivals", "Christian Conferences", "Choir Performances", "Christian Youth Events", "Family Events", "Gospel Awards", "Gospel Jazz", "Christian Afrobeats", "Church Events", "Community Events"];

export function minPrice(e: Pick<EventSummary, "ticket_types">): number {
  const prices = e.ticket_types.map((t) => t.price_cents);
  return prices.length ? Math.min(...prices) : 0;
}
export function formatPrice(cents: number): string {
  return cents === 0 ? "Free" : `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
}
export function fromPrice(e: Pick<EventSummary, "ticket_types">): string {
  const p = minPrice(e);
  const currency = e.ticket_types.find((t) => t.price_cents === p)?.currency ?? "CAD";
  return p === 0 ? "Free" : `From ${formatPrice(p)} ${currency}`;
}

export type Availability = "On Sale" | "Coming Soon" | "Selling Fast" | "Almost Sold Out" | "Sold Out" | "Free Registration" | "Waitlist Available" | "Registration Closed" | "Cancelled" | "Completed";

/** Availability comes from the ticket rows: sold vs quantity, the event's dates and its status. */
export function availability(e: Pick<EventSummary, "status" | "starts_at" | "ends_at" | "ticket_types">, now = new Date()): Availability {
  if (e.status === "cancelled") return "Cancelled";
  if (new Date(e.ends_at) < now) return "Completed";
  if (e.status === "coming_soon") return "Coming Soon";
  if (e.status === "closed") return "Registration Closed";
  const qty = e.ticket_types.reduce((s, t) => s + t.quantity, 0);
  const sold = e.ticket_types.reduce((s, t) => s + Math.min(t.sold, t.quantity), 0);
  if (qty > 0 && sold >= qty) return e.status === "waitlist" ? "Waitlist Available" : "Sold Out";
  if (minPrice(e) === 0 && e.ticket_types.every((t) => t.price_cents === 0)) return "Free Registration";
  const ratio = qty ? sold / qty : 0;
  if (ratio >= 0.9) return "Almost Sold Out";
  if (ratio >= 0.7) return "Selling Fast";
  return "On Sale";
}
/** No fallback to built-in checkout: only events linked to SnappyStub can sell. */
export function hasSnappyTicketing(e: Pick<EventSummary, "ticketing_provider" | "snappystub_url">): boolean {
  return e.ticketing_provider === "snappystub" && !!e.snappystub_url?.startsWith("https://");
}
export function canBuy(a: Availability) {
  return ["On Sale", "Selling Fast", "Almost Sold Out", "Free Registration"].includes(a);
}
export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric", year: "numeric" }) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Toronto", ...opts });
}
export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-CA", { timeZone: "America/Toronto", hour: "numeric", minute: "2-digit" });
}
