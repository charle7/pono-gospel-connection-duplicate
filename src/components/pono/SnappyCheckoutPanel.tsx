import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { startSnappyCheckout } from "@/lib/snappystub.functions";
import { canBuy, formatPrice, type Availability } from "@/lib/pono";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { inputCls } from "./Field";

const btn = "mt-4 w-full rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60";

/** Ticket checkout for events sold through SnappyStub: holds the tickets, then opens SnappyStub's payment page in a window over this page. */
export function SnappyCheckoutPanel({ eventId, slug, availability: a, qty, total, count, currency, onDone }: {
  eventId: string; slug: string; availability: Availability; qty: Record<string, number>; total: number; count: number; currency: string; onDone: () => void;
}) {
  const start = useServerFn(startSnappyCheckout);
  const qc = useQueryClient();
  const [checkout, setCheckout] = useState<{ url: string; held: boolean } | null>(null);
  // Repeating the same selection reuses the same request, so a double click never holds tickets twice.
  const request = useRef<{ key: string; id: string } | null>(null);

  const buy = useMutation({
    mutationFn: async (email: string) => {
      const items = Object.entries(qty).filter(([, n]) => n > 0).map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }));
      const key = JSON.stringify([email, items]);
      if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() };
      const r = await start({ data: { eventId, email, items, requestId: request.current.id } });
      if ("error" in r) throw new Error(r.error);
      return r;
    },
    onSuccess: setCheckout,
    onError: (e) => toast.error(e.message),
  });
  const close = () => {
    setCheckout(null);
    request.current = null;
    onDone();
    void qc.invalidateQueries({ queryKey: ["event", slug] });
    void qc.invalidateQueries({ queryKey: ["events"] });
  };

  if (!canBuy(a)) return <button disabled className={btn}>{a}</button>;
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); buy.mutate(String(new FormData(e.currentTarget).get("email") ?? "")); }} className="mt-4 grid gap-3">
        <input name="email" type="email" required maxLength={254} placeholder="Email for your tickets" aria-label="Email for your tickets" autoComplete="email" className={inputCls} />
        <button disabled={!count || buy.isPending} className={btn + " mt-0"}>
          {buy.isPending ? "Holding your tickets…" : count ? `Buy Tickets · ${total ? `${formatPrice(total)} ${currency}` : "Free"}` : "Select tickets"}
        </button>
        <p className="text-center text-xs text-muted-foreground">Secure checkout by SnappyStub, without leaving this page. Any fees are shown before you pay.</p>
      </form>
      <Dialog open={!!checkout} onOpenChange={(open) => { if (!open) close(); }}>
        {checkout && <DialogContent className="max-h-[94vh] w-[calc(100%-1rem)] max-w-3xl overflow-y-auto p-4 sm:p-6">
          <DialogTitle className="pr-8">Checkout</DialogTitle>
          <DialogDescription>{checkout.held ? "Your tickets are held while you pay." : "Choose your tickets and pay on the SnappyStub page below."}</DialogDescription>
          <iframe src={checkout.url} title="Secure checkout on SnappyStub" allow="payment" className="h-[70vh] w-full rounded-xl border border-border bg-card" />
          <a href={checkout.url} target="_blank" rel="noopener" className="text-center text-sm font-semibold text-primary">Trouble paying here? Open checkout in a new tab</a>
        </DialogContent>}
      </Dialog>
    </>
  );
}
