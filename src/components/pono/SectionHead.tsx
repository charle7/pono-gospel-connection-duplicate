import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

export function SectionHead({ kicker, title, link, dark }: { kicker: string; title: string; link?: { to: "/events" | "/artists" | "/videos" | "/media" | "/advertise"; label: string }; dark?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
      <div className="min-w-0">
        <p className={`text-sm font-semibold uppercase tracking-[0.2em] ${dark ? "text-gold" : "text-primary"}`}>{kicker}</p>
        <h2 className="mt-1 text-3xl font-bold sm:text-4xl">{title}</h2>
      </div>
      {link && <Link to={link.to} className={`hidden items-center gap-1 text-sm font-semibold sm:flex ${dark ? "text-gold" : "text-primary"}`}>{link.label}<ArrowRight className="size-4" /></Link>}
    </div>
  );
}
