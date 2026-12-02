/** Mirrors place_order's rounding: discount = round(subtotal * pct / 100). */
export function discountedTotal(subtotalCents: number, percentOff: number): number {
  const pct = Math.min(Math.max(percentOff, 0), 100);
  return subtotalCents - Math.round((subtotalCents * pct) / 100);
}
