import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isSnappyUrl, resizeHeight, snappyEmbedUrl, snappyWebhookSchema, verifySnappySignature } from "@/lib/snappystub";
import { hasSnappyTicketing } from "@/lib/pono";
import { summarizeSnappyOrders } from "@/lib/snappystub-sales";

const secret = "test-signing-secret", now = 1_800_000_000_000, t = now / 1000;
const body = JSON.stringify({ id: "evt_1_paid", type: "order.paid", created: t, data: {} });
const sign = (b: string, at: number, s = secret) => `t=${at},v1=${createHmac("sha256", s).update(`${at}.${b}`).digest("hex")}`;

describe("SnappyStub notification signature", () => {
  it("accepts a notification signed with the shared secret", async () => {
    expect(await verifySnappySignature(body, sign(body, t), secret, 300, now)).toBe(true);
  });
  it("rejects a changed body, a wrong secret and a missing header", async () => {
    expect(await verifySnappySignature(body + " ", sign(body, t), secret, 300, now)).toBe(false);
    expect(await verifySnappySignature(body, sign(body, t, "other"), secret, 300, now)).toBe(false);
    expect(await verifySnappySignature(body, null, secret, 300, now)).toBe(false);
    expect(await verifySnappySignature(body, sign(body, t), "", 300, now)).toBe(false);
  });
  it("rejects a correctly signed notification older than five minutes", async () => {
    expect(await verifySnappySignature(body, sign(body, t - 301), secret, 300, now)).toBe(false);
    expect(await verifySnappySignature(body, sign(body, t - 299), secret, 300, now)).toBe(true);
  });
});

describe("SnappyStub notification contents", () => {
  const order = { order_id: "7f1c2a6e-3b7d-4c55-9f0e-2a4d5b6c7d8e", event_slug: "summer-bash", currency: "CAD", subtotal_minor: 5000, fees_minor: 300, total_minor: 5300, tickets: 2, widget_id: null };
  it("accepts paid and refunded orders and test pings", () => {
    expect(snappyWebhookSchema.safeParse({ id: "evt_a_paid", type: "order.paid", created: t, data: order }).success).toBe(true);
    expect(snappyWebhookSchema.safeParse({ id: "evt_a_refunded", type: "order.refunded", created: t, data: order }).success).toBe(true);
    expect(snappyWebhookSchema.safeParse({ id: "evt_ping", type: "ping", created: t, data: { message: "hi" } }).success).toBe(true);
  });
  it("refuses unknown kinds and negative amounts", () => {
    expect(snappyWebhookSchema.safeParse({ id: "x", type: "ticket.checked_in", created: t, data: order }).success).toBe(false);
    expect(snappyWebhookSchema.safeParse({ id: "x", type: "order.paid", created: t, data: { ...order, total_minor: -1 } }).success).toBe(false);
  });
});

describe("SnappyStub widget and checkout window", () => {
  const id = "0b7a1d2c-3e4f-4a5b-8c6d-7e8f9a0b1c2d", origin = "https://snappy-ticket-sprout.lovable.app";
  it("resizes only for this widget and keeps the height between 40 and 4000", () => {
    expect(resizeHeight({ type: "snappystub:resize", widgetId: id, height: 812.4 }, id)).toBe(812);
    expect(resizeHeight({ type: "snappystub:resize", widgetId: id, height: 99999 }, id)).toBe(4000);
    expect(resizeHeight({ type: "snappystub:resize", widgetId: id, height: 1 }, id)).toBe(40);
    expect(resizeHeight({ type: "snappystub:resize", widgetId: "other", height: 500 }, id)).toBeNull();
    expect(resizeHeight({ type: "something-else", widgetId: id, height: 500 }, id)).toBeNull();
    expect(resizeHeight("snappystub:resize", id)).toBeNull();
  });
  it("opens only pages on the connected SnappyStub address", () => {
    expect(isSnappyUrl(`${origin}/checkout/abc?t=1`, origin)).toBe(true);
    expect(isSnappyUrl("https://evil.example/checkout/abc", origin)).toBe(false);
    expect(isSnappyUrl("javascript:alert(1)", origin)).toBe(false);
    expect(snappyEmbedUrl(origin, id)).toBe(`${origin}/embed/${id}`);
    expect(snappyEmbedUrl(origin, "not-an-id")).toBeNull();
  });
});

describe("SnappyStub sales totals", () => {
  it("counts paid orders only and keeps currencies apart", () => {
    expect(summarizeSnappyOrders([
      { status: "paid", currency: "CAD", total_minor: 5300, tickets: 2 },
      { status: "paid", currency: "USD", total_minor: 2000, tickets: 1 },
      { status: "refunded", currency: "CAD", total_minor: 9900, tickets: 4 },
    ])).toEqual({ paidOrders: 2, tickets: 3, refundedOrders: 1, sales: [{ currency: "CAD", minor: 5300 }, { currency: "USD", minor: 2000 }] });
  });
});


describe("SnappyStub-only ticket sales", () => {
  it("blocks the built-in checkout on every older event even if a URL is set", () => {
    expect(hasSnappyTicketing({ ticketing_provider: "builtin", snappystub_url: "https://snappy-ticket-sprout.lovable.app/events/test" })).toBe(false);
    expect(hasSnappyTicketing({})).toBe(false);
  });
  it("requires synced SnappyStub ticketing with a secure event page", () => {
    expect(hasSnappyTicketing({ ticketing_provider: "snappystub", snappystub_url: null })).toBe(false);
    expect(hasSnappyTicketing({ ticketing_provider: "snappystub", snappystub_url: "https://snappy-ticket-sprout.lovable.app/events/test" })).toBe(true);
  });
});
