export type SnappyOrderRow = { status: string; currency: string; total_minor: number; tickets: number };

/** Sales reported by SnappyStub. Refunded orders never count towards sales or tickets sold. */
export function summarizeSnappyOrders(rows: SnappyOrderRow[]) {
  const paid = rows.filter((r) => r.status === "paid");
  const byCurrency = new Map<string, number>();
  for (const r of paid) byCurrency.set(r.currency, (byCurrency.get(r.currency) ?? 0) + r.total_minor);
  return {
    paidOrders: paid.length, tickets: paid.reduce((n, r) => n + r.tickets, 0),
    refundedOrders: rows.length - paid.length,
    sales: [...byCurrency.entries()].map(([currency, minor]) => ({ currency, minor })),
  };
}
