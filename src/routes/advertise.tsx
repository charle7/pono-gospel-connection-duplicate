import { createFileRoute } from "@tanstack/react-router";
import { ContactForm } from "@/components/pono/ContactForm";

const PKGS = [["Homepage banner", "Premium placement in the home page sponsor showcase.", "From $450 / month"], ["Event page sponsor", "Your brand beside the ticket panel on selected events.", "From $250 / event"], ["Newsletter feature", "A sponsored block in our city newsletters.", "From $180 / send"]];

export const Route = createFileRoute("/advertise")({
  head: () => ({ meta: [
    { title: "Advertise with O2 Entertainment" }, { name: "description", content: "Reach gospel and Christian audiences across Canada with O2 Entertainment sponsorships and ads." },
    { property: "og:title", content: "Advertise with O2 Entertainment" }, { property: "og:description", content: "Sponsorships and ads for gospel audiences across Canada." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => (
    <div className="container-pono py-12">
      <h1 className="text-4xl font-extrabold">Advertise with O2 Entertainment</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">Put your ministry, business or brand in front of gospel music fans in nine Canadian cities. Sample packages below; prices are illustrative.</p>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {PKGS.map(([t, d, p]) => <div key={t} className="rounded-2xl border border-border bg-card p-6"><h2 className="text-xl font-bold">{t}</h2><p className="mt-2 text-sm text-muted-foreground">{d}</p><p className="mt-4 font-semibold text-primary">{p}</p></div>)}
      </div>
      <div className="mt-14 max-w-2xl"><h2 className="text-2xl font-bold">Request a media kit</h2><div className="mt-6"><ContactForm kind="advertising" subject="Advertising inquiry" cta="Send inquiry" /></div></div>
    </div>
  ),
});
