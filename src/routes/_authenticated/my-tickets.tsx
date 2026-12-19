import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { formatDate, formatPrice, formatTime } from "@/lib/pono";

export const Route = createFileRoute("/_authenticated/my-tickets")({
  head: () => ({ meta: [{ title: "My Tickets — O2 Entertainment" }, { name: "robots", content: "noindex" }] }),
  component: MyTickets,
});

function MyTickets() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const orders = useQuery({
    queryKey: ["my-orders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("orders")
        .select("id,status,total_cents,discount_cents,created_at,refund_reason,events(slug,title,venue,city,starts_at),tickets(id,code,status,checked_in_at,attendee_name,price_cents,ticket_types(name))")
        .eq("user_id", user!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const waitlist = useQuery({
    queryKey: ["my-waitlist", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("waitlist_entries").select("id,quantity,events(slug,title,starts_at)").eq("user_id", user!.id)).data ?? [],
  });
  const refund = useMutation({
    mutationFn: async (id: string) => {
      const reason = window.prompt("Why would you like a refund? (optional)") ?? "";
      const { error } = await supabase.rpc("request_refund", { p_order: id, p_reason: reason });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Refund requested. The organizer will review it."); qc.invalidateQueries({ queryKey: ["my-orders"] }); },
    onError: (e) => toast.error(e.message),
  });
  const leave = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("waitlist_entries").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-waitlist"] }),
  });

  return (
    <div className="container-pono py-12">
      <h1 className="text-4xl font-bold">My Tickets</h1>
      <p className="mt-2 text-muted-foreground">Show the QR code at the door. Each code admits one person.</p>
      {orders.isLoading && <p className="mt-8">Loading your tickets…</p>}
      {orders.data?.length === 0 && <div className="mt-8 rounded-2xl bg-secondary p-8 text-center"><p>You have no tickets yet.</p><Link to="/events" className="mt-3 inline-block font-semibold text-primary">Find an event</Link></div>}
      <div className="mt-8 grid gap-8">
        {orders.data?.map((o) => {
          const ev = o.events;
          const upcoming = ev ? new Date(ev.starts_at) > new Date() : false;
          return (
            <section key={o.id} className="rounded-2xl border border-border bg-card p-6">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="min-w-0">
                  {ev && <Link to="/events/$slug" params={{ slug: ev.slug }} className="text-xl font-bold hover:text-primary">{ev.title}</Link>}
                  {ev && <p className="text-sm text-muted-foreground">{formatDate(ev.starts_at)} · {formatTime(ev.starts_at)} · {ev.venue}, {ev.city}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">Order {o.id.slice(0, 8).toUpperCase()} · {formatPrice(o.total_cents)}{o.total_cents ? " CAD" : ""}{o.discount_cents ? ` (saved ${formatPrice(o.discount_cents)})` : ""} · test payment</p>
                </div>
                <span className="h-fit rounded-full bg-secondary px-3 py-1 text-xs font-semibold capitalize">{o.status.replace("_", " ")}</span>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {o.tickets.map((t) => (
                  <div key={t.id} className={`flex items-center gap-4 rounded-xl border border-border p-4 ${t.status !== "valid" ? "opacity-50" : ""}`}>
                    <div className="shrink-0 rounded-lg bg-white p-2"><QRCodeSVG value={t.code} size={88} aria-label={`Ticket QR code ${t.code}`} /></div>
                    <div className="min-w-0">
                      <p className="font-semibold">{t.ticket_types?.name}</p>
                      <p className="font-mono text-sm tracking-wider">{t.code}</p>
                      <p className="text-xs text-muted-foreground">{t.status === "refunded" ? "Refunded" : t.checked_in_at ? "Checked in" : "Valid"}</p>
                    </div>
                  </div>
                ))}
              </div>
              {o.status === "paid" && upcoming && <button onClick={() => refund.mutate(o.id)} className="mt-4 text-sm font-semibold text-primary">Request a refund</button>}
            </section>
          );
        })}
      </div>
      {(waitlist.data?.length ?? 0) > 0 && (
        <section className="mt-12">
          <h2 className="text-2xl font-bold">Waitlists</h2>
          <ul className="mt-4 grid gap-2">
            {waitlist.data?.map((w) => (
              <li key={w.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border p-4">
                <span className="min-w-0 truncate">{w.events?.title} · {w.quantity} ticket{w.quantity > 1 ? "s" : ""}</span>
                <button onClick={() => leave.mutate(w.id)} className="text-sm text-muted-foreground">Leave</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
