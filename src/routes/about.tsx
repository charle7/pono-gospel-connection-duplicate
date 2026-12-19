import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [
    { title: "About O2 Entertainment" }, { name: "description", content: "O2 Entertainment connects Canada's gospel community with concerts, worship nights and Christian events." },
    { property: "og:title", content: "About O2 Entertainment" }, { property: "og:description", content: "Stage & Story." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => (
    <div className="container-pono max-w-3xl py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">About us</p>
      <h1 className="mt-2 text-5xl font-extrabold">Stage & Story.</h1>
      <p className="mt-6 text-lg leading-relaxed">O2 Entertainment is a home for gospel music and Christian live events in Canada. We help audiences find concerts, worship nights, conferences and festivals in their city, and we give churches, artists and promoters the tools to sell tickets and grow their community.</p>
      <p className="mt-4 leading-relaxed">From African and Caribbean gospel to contemporary worship and gospel jazz, O2 Entertainment celebrates the full range of the music and the people who make it.</p>
      <p className="mt-4 rounded-xl bg-secondary p-4 text-sm">This is a demonstration website. Events, artists, sponsors and organizers shown are fictional samples.</p>
      <div className="mt-8 flex gap-3"><Link to="/events" className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">Explore events</Link><Link to="/submit-event" className="rounded-full border border-border px-6 py-3 font-semibold">List your event</Link></div>
    </div>
  ),
});
