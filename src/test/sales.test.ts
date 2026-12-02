import { describe, it, expect } from "vitest";
import { discountedTotal } from "@/lib/checkout";
import { summarizeSales } from "@/lib/analytics";

describe("discount", () => {
  it("takes the percent off the subtotal", () => expect(discountedTotal(10000, 20)).toBe(8000));
  it("rounds the discount to the nearest cent", () => expect(discountedTotal(4999, 10)).toBe(4499));
  it("never goes below zero", () => expect(discountedTotal(4500, 150)).toBe(0));
});

describe("sales summary", () => {
  const now = new Date("2026-12-02T12:00:00Z");
  const r = (status: string, cents: number, email = "a@x.com") => ({ total_cents: cents, status, created_at: "2026-12-01T10:00:00Z", buyer_email: email, event: "Night", tickets: 2 });
  it("excludes refunded orders from revenue", () => expect(summarizeSales([r("paid", 5000), r("refunded", 3000)], now).revenue).toBe(5000));
  it("counts unique customers by email", () => expect(summarizeSales([r("paid", 1, "A@x.com"), r("paid", 1, "a@x.com")], now).customers).toBe(1));
});
