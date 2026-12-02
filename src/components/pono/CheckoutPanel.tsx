import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { canBuy, formatPrice, type Availability } from "@/lib/pono";
import { discountedTotal } from "@/lib/checkout";
import { inputCls } from "./Field";

const btn = "mt-4 w-full rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60";

export function CheckoutPanel({ eventId, availability: a, qty, total, count, onDone }: {
  eventId: string; availability: Availability; qty: Record<string, number>; total: number; count: number; onDone: () => void;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [pct, setPct] = useState(0);

  const waitlist = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("waitlist_entries").insert({ event_id: eventId, user_id: user!.id, email: user!.email ?? "", name: String(user!.user_metadata["full_name"] ?? ""), quantity: Math.min(Math.max(count, 1), 10) });
      if (error) throw new Error(error.code === "23505" ? "You're already on the waitlist" : error.message);
    },
    onSuccess: () => toast.success("You're on the waitlist. We'll email you if tickets open up."),
    onError: (e) => toast.error(e.message),
  });
  const apply = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("check_discount", { p_code: code, p_event: eventId });
      if (error) throw error;
      if (!data) throw new Error("That code isn't valid for this event");
      return data;
    },
    onSuccess: (p) => { setPct(p); toast.success(`${p}% off applied`); },
    onError: (e) => { setPct(0); toast.error(e.message); },
  });
  const pay = useMutation({
    mutationFn: async (f: FormData) => {
      const items = Object.entries(qty).filter(([, n]) => n > 0).map(([ticket_type_id, n]) => ({ ticket_type_id, qty: n }));
      const { data, error } = await supabase.rpc("place_order", {
        p_event: eventId, p_items: items, p_code: pct ? code : "",
        p_name: String(f.get("name") ?? ""), p_email: String(f.get("email") ?? ""),
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("You're going! Your e-tickets are in My Tickets.");
      onDone();
      qc.invalidateQueries();
      navigate({ to: "/my-tickets" });
    },
    onError: (e) => toast.error(e.message),
  });

  if (a === "Waitlist Available" || a === "Sold Out") {
    if (!user) return <Link to="/auth" className={btn + " block text-center"}>Sign in to join the waitlist</Link>;
    return <button onClick={() => waitlist.mutate()} disabled={waitlist.isPending} className={btn}>Join the waitlist</button>;
  }
  if (!canBuy(a)) return <button disabled className={btn}>{a}</button>;
  if (!count) return <button disabled className={btn}>Select tickets</button>;
  if (!user) return <Link to="/auth" className={btn + " block text-center"}>Sign in to check out</Link>;
  if (!open) return <button onClick={() => setOpen(true)} className={btn}>Checkout · {count} ticket{count > 1 ? "s" : ""}</button>;

  const final = discountedTotal(total, pct);
  return (
    <form onSubmit={(e) => { e.preventDefault(); pay.mutate(new FormData(e.currentTarget)); }} className="mt-4 grid gap-3">
      <input name="name" required maxLength={120} placeholder="Name on tickets" aria-label="Name on tickets" defaultValue={String(user.user_metadata["full_name"] ?? "")} className={inputCls} />
      <input name="email" type="email" required maxLength={320} placeholder="Email" aria-label="Email for tickets" defaultValue={user.email ?? ""} className={inputCls} />
      <div className="flex gap-2">
        <input value={code} onChange={(e) => { setCode(e.target.value); setPct(0); }} placeholder="Discount code" aria-label="Discount code" className={inputCls} />
        <button type="button" onClick={() => apply.mutate()} disabled={!code || apply.isPending} className="shrink-0 rounded-lg border border-border px-3 text-sm font-semibold">Apply</button>
      </div>
      {pct > 0 && <p className="text-sm text-primary">{pct}% off · you save {formatPrice(total - final)}</p>}
      <button disabled={pay.isPending} className={btn}>{pay.isPending ? "Processing…" : final ? `Pay ${formatPrice(final)} CAD (test)` : "Get free tickets"}</button>
      <p className="text-center text-xs text-muted-foreground">Test checkout: no card is charged and no real money moves.</p>
    </form>
  );
}
