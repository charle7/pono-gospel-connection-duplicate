export type SaleRow = { total_cents: number; status: string; created_at: string; buyer_email: string; event: string; tickets: number };

/** Revenue and tickets count only orders that were not refunded or cancelled. */
export function summarizeSales(rows: SaleRow[], now = new Date()) {
  const live = rows.filter((r) => r.status === "paid" || r.status === "refund_requested");
  const revenue = live.reduce((s, r) => s + r.total_cents, 0);
  const tickets = live.reduce((s, r) => s + r.tickets, 0);
  const customers = new Set(live.map((r) => r.buyer_email.toLowerCase())).size;
  const daily: { day: string; cents: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000).toISOString().slice(0, 10);
    daily.push({ day: d, cents: 0 });
  }
  const idx = new Map(daily.map((d, i) => [d.day, i]));
  const byEvent = new Map<string, number>();
  for (const r of live) {
    const i = idx.get(r.created_at.slice(0, 10));
    if (i !== undefined) daily[i]!.cents += r.total_cents;
    byEvent.set(r.event, (byEvent.get(r.event) ?? 0) + r.total_cents);
  }
  const top = [...byEvent].map(([event, cents]) => ({ event, cents })).sort((a, b) => b.cents - a.cents).slice(0, 5);
  return { revenue, tickets, customers, orders: live.length, daily, top };
}
