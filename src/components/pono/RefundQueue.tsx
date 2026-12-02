import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/pono";

/** Refund requests for the given events, or every event the viewer manages when eventIds is omitted. */
export function RefundQueue({ eventIds }: { eventIds?: string[] }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["refunds", eventIds?.join() ?? "all"],
    queryFn: async () => {
      let r = supabase.from("orders").select("id,buyer_name,buyer_email,total_cents,refund_reason,events(title)").eq("status", "refund_requested").order("created_at");
      if (eventIds) r = r.in("event_id", eventIds);
      return (await r).data ?? [];
    },
  });
  const resolve = useMutation({
    mutationFn: async ({ id, approve }: { id: string; approve: boolean }) => {
      const { error } = await supabase.rpc("resolve_refund", { p_order: id, p_approve: approve });
      if (error) throw error;
    },
    onSuccess: (_d, v) => { toast.success(v.approve ? "Refunded — tickets released back to sale" : "Refund declined"); qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-xl font-bold">Refund requests ({q.data?.length ?? 0})</h2>
      {q.data?.length === 0 && <p className="mt-2 text-sm text-muted-foreground">No open requests.</p>}
      <ul className="mt-3 grid gap-3">
        {q.data?.map((o) => (
          <li key={o.id} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0 text-sm">
              <p className="font-semibold">{o.buyer_name} · {formatPrice(o.total_cents)} · {o.events?.title}</p>
              <p className="truncate text-muted-foreground">{o.buyer_email}{o.refund_reason ? ` — “${o.refund_reason}”` : ""}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => resolve.mutate({ id: o.id, approve: true })} className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground">Approve</button>
              <button onClick={() => resolve.mutate({ id: o.id, approve: false })} className="rounded-full border border-border px-4 py-1.5 text-sm">Decline</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
