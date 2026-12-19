import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getSnappyStatus, syncSnappyNow } from "@/lib/snappystub.functions";
import { SNAPPYSTUB_WEBHOOK_URL } from "@/lib/snappystub";
import { summarizeSnappyOrders } from "@/lib/snappystub-sales";
import { formatDate, formatPrice } from "@/lib/pono";
import { Field, inputCls } from "../Field";

const card = "rounded-2xl border border-border bg-card p-6";
const btn = "rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60";

export function SnappyStubPanel() {
  const qc = useQueryClient();
  const statusFn = useServerFn(getSnappyStatus), syncFn = useServerFn(syncSnappyNow);
  const status = useQuery({ queryKey: ["snappystub-status"], queryFn: () => statusFn() });
  const settings = useQuery({ queryKey: ["snappystub-settings"], queryFn: async () => (await supabase.from("snappystub_settings").select("*").maybeSingle()).data });
  const orders = useQuery({
    queryKey: ["snappystub-orders"],
    queryFn: async () => (await supabase.from("snappystub_orders").select("order_id,event_slug,status,currency,total_minor,tickets,created_at,events(title)").order("created_at", { ascending: false }).limit(1000)).data ?? [],
  });
  const refresh = () => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("snappystub") || q.queryKey[0] === "events" });
  const sync = useMutation({
    mutationFn: async () => { const r = await syncFn(); if (!r.ok) throw new Error(r.error); return r.count; },
    onSuccess: (n) => { toast.success(`${n} SnappyStub event${n === 1 ? "" : "s"} updated`); void refresh(); },
    onError: (e) => { toast.error(e.message); void refresh(); },
  });
  const save = useMutation({
    mutationFn: async (f: FormData) => {
      const origin = String(f.get("origin") ?? "").trim().replace(/\/+$/, "").toLowerCase(), widget = String(f.get("widget") ?? "").trim().toLowerCase();
      if (!/^https:\/\/[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(origin)) throw new Error("Enter the SnappyStub address, starting with https://");
      if (widget && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(widget)) throw new Error("The widget ID is the long code in the widget's embed address");
      const { error } = await supabase.from("snappystub_settings").update({ app_origin: origin, grid_widget_id: widget || null, updated_at: new Date().toISOString() }).eq("id", true);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("SnappyStub settings saved"); void refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const s = summarizeSnappyOrders(orders.data ?? []);
  const ready = status.data?.apiKeySet && status.data.webhookSecretSet;
  return (
    <div className="grid gap-6">
      <div className={card}>
        <h3 className="font-bold">Connection</h3>
        <p className="mt-2 text-sm text-muted-foreground">Every event sells only through SnappyStub. Events without synced SnappyStub tickets cannot be purchased here.</p>
        <ul className="mt-3 grid gap-1 text-sm">
          <li>{status.data?.apiKeySet ? "✓ SnappyStub key saved" : "• SnappyStub key not added yet"}</li>
          <li>{status.data?.webhookSecretSet ? "✓ Notification signing secret saved" : "• Notification signing secret not added yet"}</li>
          <li>{settings.data?.last_synced_at ? `✓ Events last updated ${formatDate(settings.data.last_synced_at, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} (${settings.data.last_sync_count ?? 0} on sale)` : "• Events have not been updated from SnappyStub yet"}</li>
          {settings.data?.last_sync_error && <li className="text-destructive">Last update failed: {settings.data.last_sync_error}</li>}
        </ul>
        <button onClick={() => sync.mutate()} disabled={sync.isPending || !status.data?.apiKeySet} className={btn + " mt-4"}>{sync.isPending ? "Updating…" : "Update events now"}</button>
        {!ready && <p className="mt-3 text-sm text-muted-foreground">Connect the SnappyStub account in Connectors, then add SNAPPYSTUB_WEBHOOK_SECRET in Project Settings → Secrets. Never paste the secret into chat.</p>}
        <p className="mt-4 text-sm font-semibold">Notification address to paste into SnappyStub</p>
        <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <code className="truncate rounded-lg bg-muted px-3 py-2 text-xs">{SNAPPYSTUB_WEBHOOK_URL}</code>
          <button type="button" onClick={() => { void navigator.clipboard.writeText(SNAPPYSTUB_WEBHOOK_URL); toast.success("Address copied"); }} className="rounded-lg border border-border px-3 py-2 text-sm font-semibold">Copy</button>
        </div>
      </div>
      {settings.data && <form key={settings.data.updated_at} onSubmit={(e) => { e.preventDefault(); save.mutate(new FormData(e.currentTarget)); }} className={card + " grid gap-4"}>
        <h3 className="font-bold">Widget settings</h3>
        <Field label="SnappyStub address"><input name="origin" required defaultValue={settings.data.app_origin} className={inputCls} /></Field>
        <Field label="Upcoming events widget ID (optional, shown on Event tickets)"><input name="widget" defaultValue={settings.data.grid_widget_id ?? ""} placeholder="00000000-0000-0000-0000-000000000000" className={inputCls} /></Field>
        <button disabled={save.isPending} className={btn + " justify-self-start"}>Save settings</button>
      </form>}
      <div className={card}>
        <h3 className="font-bold">SnappyStub sales</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          {[["Paid orders", String(s.paidOrders)], ["Tickets sold", String(s.tickets)], ["Sales", s.sales.length ? s.sales.map((x) => `${formatPrice(x.minor)} ${x.currency}`).join(" · ") : "$0"], ["Refunded orders", String(s.refundedOrders)]].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-secondary p-5"><p className="text-xs uppercase tracking-widest text-muted-foreground">{k}</p><p className="mt-1 text-xl font-bold">{v}</p></div>
          ))}
        </div>
        {orders.data?.length ? (
          <ol className="mt-5 divide-y divide-border text-sm">
            {orders.data.slice(0, 25).map((o) => (
              <li key={o.order_id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2">
                <span className="truncate">{o.events?.title ?? o.event_slug} · {o.tickets} ticket{o.tickets === 1 ? "" : "s"} · {formatDate(o.created_at, { month: "short", day: "numeric" })}</span>
                <span className="shrink-0 font-semibold">{o.status === "refunded" ? "Refunded" : `${formatPrice(o.total_minor)} ${o.currency}`}</span>
              </li>
            ))}
          </ol>
        ) : <p className="mt-4 text-sm text-muted-foreground">No SnappyStub sales have been reported yet.</p>}
      </div>
    </div>
  );
}
