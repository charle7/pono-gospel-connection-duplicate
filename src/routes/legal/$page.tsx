import { createFileRoute, notFound } from "@tanstack/react-router";

const PAGES: Record<string, { title: string; body: string[] }> = {
  privacy: { title: "Privacy policy", body: ["O2 Entertainment collects only the information needed to sell tickets, send the newsletters you opt into and answer your messages.", "We never sell personal information. You can ask us to access, correct or delete your data at any time by contacting us.", "This draft policy is sample content and must be reviewed for PIPEDA and provincial requirements before launch."] },
  terms: { title: "Terms of service", body: ["By using O2 Entertainment you agree to purchase tickets only for personal use and to follow each venue's rules.", "Event details are provided by organizers, who are responsible for delivering their events.", "These sample terms must be reviewed by legal counsel before launch."] },
  refunds: { title: "Refund policy", body: ["Unless an event states otherwise, tickets can be refunded up to 7 days before the event.", "If an event is cancelled, all ticket holders receive a full refund automatically.", "Service fees are non-refundable except for cancelled events. This is sample policy text."] },
};

export const Route = createFileRoute("/legal/$page")({
  loader: ({ params }) => { const p = PAGES[params.page]; if (!p) throw notFound(); return p; },
  head: ({ loaderData }) => ({ meta: [
    { title: `${loaderData?.title ?? "Legal"} — O2 Entertainment` }, { name: "description", content: `O2 Entertainment ${loaderData?.title ?? "legal information"}.` },
    { property: "og:title", content: `${loaderData?.title ?? "Legal"} — O2 Entertainment` }, { property: "og:description", content: `O2 Entertainment ${loaderData?.title ?? "legal information"}.` },
    { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary" },
  ] }),
  errorComponent: () => <div className="container-pono py-24">This page didn't load.</div>,
  notFoundComponent: () => <div className="container-pono py-24 text-center">Page not found.</div>,
  component: () => {
    const p = Route.useLoaderData();
    return <div className="container-pono max-w-3xl py-16"><h1 className="text-4xl font-extrabold">{p.title}</h1>{p.body.map((b, k) => <p key={k} className="mt-4 leading-relaxed">{b}</p>)}</div>;
  },
});
