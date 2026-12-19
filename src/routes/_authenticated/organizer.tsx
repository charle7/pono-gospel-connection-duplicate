import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { formatDate, formatPrice } from "@/lib/pono";
import { CheckInScanner } from "@/components/pono/CheckInScanner";
import { RefundQueue } from "@/components/pono/RefundQueue";
import { inputCls } from "@/components/pono/Field";

export const Route = createFileRoute("/_authenticated/organizer")({
  head: () => ({ meta: [{ title: "Organizer dashboard — O2 Entertainment" }, { name: "robots", content: "noindex" }] }),
  component: Organizer,
});

function Organizer() {
  const { isOrganizer, isAdmin, organizerIds, user } = useAuth();
  const qc = useQueryClient();
  const [sel, setSel] = useState<string | null>(null);
  const events = useQuery({
    queryKey: ["org-events", user?.id, isAdmin, organizerIds.join()],
    enabled: isOrganizer,
    queryFn: async () => {
      let q = supabase.from("events").select("id,slug,title,starts_at,status,city,banner_url,ticket_types(id,name,price_cents,quantity,sold)").order("starts_at");
      if (!isAdmin) q = q.in("organizer_id", organizerIds);
      return (await q).data ?? [];
    },
  });
  const ev = events.data?.find((e) => e.id === sel) ?? events.data?.[0];
  const tickets = useQuery({
    queryKey: ["org-tickets", ev?.id], enabled: !!ev,
    queryFn: async () => (await supabase.from("tickets").select("id,code,attendee_name,status,checked_in_at,ticket_types(name)").eq("event_id", ev!.id).order("created_at")).data ?? [],
  });
  const waitlist = useQuery({
    queryKey: ["org-waitlist", ev?.id], enabled: !!ev,
    queryFn: async () => (await supabase.from("waitlist_entries").select("id,name,email,quantity,created_at").eq("event_id", ev!.id).order("created_at")).data ?? [],
  });
  const update = useMutation({
    mutationFn: async (f: FormData) => {
      const { error } = await supabase.from("events").update({ status: String(f.get("status")), banner_url: String(f.get("banner_url") || "") || null }).eq("id", ev!.id);
      if (error) throw error;
      for (const t of ev!.ticket_types) {
        const price = Math.round(Number(f.get(`price-${t.id}`)) * 100), quantity = Number(f.get(`qty-${t.id}`));
        if (Number.isFinite(price) && Number.isFinite(quantity) && quantity >= t.sold) {
          const r = await supabase.from("ticket_types").update({ price_cents: price, quantity }).eq("id", t.id);
          if (r.error) throw r.error;
        }
      }
    },
    onSuccess: () => { toast.success("Event updated"); qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });

  if (!isOrganizer) return <div className="container-pono py-24 text-center"><h1 className="text-3xl font-bold">Organizer access needed</h1><p className="mt-2 text-muted-foreground">Ask a O2 Entertainment admin to link your account to your organization.</p><Link to="/submit-event" className="mt-4 inline-block font-semibold text-primary">Submit an event instead</Link></div>;

  const sold = ev?.ticket_types.reduce((s, t) => s + t.sold, 0) ?? 0;
  const cap = ev?.ticket_types.reduce((s, t) => s + t.quantity, 0) ?? 0;
  const gross = ev?.ticket_types.reduce((s, t) => s + t.sold * t.price_cents, 0) ?? 0;
  const checked = tickets.data?.filter((t) => t.checked_in_at).length ?? 0;
  return (
    <div className="container-pono py-12">
      <h1 className="text-4xl font-bold">Organizer dashboard</h1>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium">Event</label>
        <select aria-label="Choose event" value={ev?.id ?? ""} onChange={(e) => setSel(e.target.value)} className={inputCls + " max-w-md"}>
          {events.data?.map((e) => <option key={e.id} value={e.id}>{e.title} — {formatDate(e.starts_at)}</option>)}
        </select>
      </div>
      {ev && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            {[["Tickets sold", `${sold} / ${cap}`], ["Gross sales", `${formatPrice(gross)} CAD`], ["Checked in", String(checked)], ["Waitlist", String(waitlist.data?.length ?? 0)]].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-secondary p-5"><p className="text-xs uppercase tracking-widest text-muted-foreground">{k}</p><p className="mt-1 text-2xl font-bold">{v}</p></div>
            ))}
          </div>
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <CheckInScanner />
            <form key={ev.id} onSubmit={(e) => { e.preventDefault(); update.mutate(new FormData(e.currentTarget)); }} className="grid gap-3 rounded-2xl border border-border bg-card p-6">
              <h2 className="text-xl font-bold">Edit event</h2>
              <label className="grid gap-1 text-sm">Status<select name="status" defaultValue={ev.status} className={inputCls}>{["published", "waitlist", "coming_soon", "closed", "cancelled", "draft"].map((s) => <option key={s}>{s}</option>)}</select></label>
              <label className="grid gap-1 text-sm">Banner image URL<input name="banner_url" defaultValue={ev.banner_url ?? ""} className={inputCls} /></label>
              {ev.ticket_types.map((t) => (
                <div key={t.id} className="grid grid-cols-[minmax(0,1fr)_6rem_6rem] items-end gap-2 text-sm">
                  <span className="truncate pb-2">{t.name}</span>
                  <label className="grid gap-1">Price $<input name={`price-${t.id}`} type="number" min={0} step="0.01" defaultValue={t.price_cents / 100} className={inputCls} /></label>
                  <label className="grid gap-1">Capacity<input name={`qty-${t.id}`} type="number" min={t.sold} defaultValue={t.quantity} className={inputCls} /></label>
                </div>
              ))}
              <button disabled={update.isPending} className="rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground">Save changes</button>
            </form>
          </div>
          <div className="mt-8"><RefundQueue eventIds={[ev.id]} /></div>
          <section className="mt-8">
            <h2 className="text-xl font-bold">Attendees ({tickets.data?.length ?? 0})</h2>
            <div className="mt-3 max-h-96 overflow-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted text-left"><tr><th className="p-2">Name</th><th className="p-2">Ticket</th><th className="p-2">Code</th><th className="p-2">Status</th></tr></thead>
                <tbody>{tickets.data?.map((t) => <tr key={t.id} className="border-t border-border"><td className="p-2">{t.attendee_name}</td><td className="p-2">{t.ticket_types?.name}</td><td className="p-2 font-mono">{t.code}</td><td className="p-2">{t.status === "refunded" ? "Refunded" : t.checked_in_at ? "Checked in" : "Not yet"}</td></tr>)}</tbody>
              </table>
            </div>
          </section>
          {(waitlist.data?.length ?? 0) > 0 && (
            <section className="mt-8">
              <h2 className="text-xl font-bold">Waitlist</h2>
              <ul className="mt-3 grid gap-1 text-sm">{waitlist.data?.map((w) => <li key={w.id}>{w.name || "—"} · {w.email} · {w.quantity}</li>)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
