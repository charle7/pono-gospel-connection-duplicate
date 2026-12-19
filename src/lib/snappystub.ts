import { z } from "zod";

/** SnappyStub ticketing: client-safe helpers shared by pages, the server and tests. */
export const SNAPPYSTUB_DEFAULT_ORIGIN = "https://snappy-ticket-sprout.lovable.app";
/** Stable address SnappyStub sends sale and refund notifications to. */
export const SNAPPYSTUB_WEBHOOK_URL = "https://project--3ce90290-a666-4383-8499-45fd7b8cbb5d.lovable.app/api/public/webhooks/snappystub";
export const SNAPPYSTUB_API_PATH = "/api/public/connect/v1";

const ticketTypeSchema = z.object({
  id: z.string().uuid(), name: z.string().min(1).max(200), price_minor: z.number().int().min(0).max(100_000_000),
  currency: z.string().regex(/^[A-Z]{3}$/), available: z.number().int().min(0).max(10_000_000),
});
export const snappyEventSchema = z.object({
  slug: z.string().min(1).max(200), title: z.string().min(1).max(300), category: z.string().max(120).nullable(),
  image_url: z.string().max(2000).nullable(), venue_name: z.string().max(300).nullable(), city: z.string().max(120).nullable(),
  country_code: z.string().max(8).nullable(), starts_at: z.string().datetime({ offset: true }), ends_at: z.string().datetime({ offset: true }),
  url: z.string().url().max(2000), ticket_types: z.array(ticketTypeSchema).max(50),
});
export const snappyEventsSchema = z.array(snappyEventSchema).max(100);

const minor = z.number().int().min(0).max(1_000_000_000);
export const snappyWebhookSchema = z.discriminatedUnion("type", [
  z.object({ id: z.string().min(1).max(160), type: z.literal("ping"), created: z.number().int().positive(), data: z.record(z.string(), z.unknown()).optional() }),
  z.object({
    id: z.string().min(1).max(160), type: z.enum(["order.paid", "order.refunded"]), created: z.number().int().positive(),
    data: z.object({
      order_id: z.string().uuid(), event_slug: z.string().min(1).max(200), currency: z.string().regex(/^[A-Z]{3}$/),
      subtotal_minor: minor, fees_minor: minor, total_minor: minor, tickets: z.number().int().min(0).max(100_000),
      widget_id: z.string().uuid().nullable().optional(),
    }),
  }),
]);

async function hmacHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * True only when the SnappyStub-Signature header ("t=<unix seconds>,v1=<hex HMAC-SHA256 of 't.body'>") matches the raw body
 * and is no more than five minutes old, so a captured notification cannot be replayed later.
 */
export async function verifySnappySignature(rawBody: string, header: string | null, secret: string, toleranceSeconds = 300, nowMs = Date.now()): Promise<boolean> {
  const m = /^t=(\d{1,12}),v1=([0-9a-f]{64})$/.exec(header ?? "");
  if (!m || !secret) return false;
  const t = Number(m[1]), given = m[2] ?? "";
  if (Math.abs(nowMs / 1000 - t) > toleranceSeconds) return false;
  const expected = await hmacHex(secret, `${t}.${rawBody}`);
  let diff = expected.length ^ given.length;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

/** The new frame height from a SnappyStub resize message for this widget, clamped; null for anything else. */
export function resizeHeight(data: unknown, widgetId: string): number | null {
  if (data === null || typeof data !== "object") return null;
  const d = data as { type?: unknown; widgetId?: unknown; height?: unknown };
  if (d.type !== "snappystub:resize" || d.widgetId !== widgetId || typeof d.height !== "number" || !Number.isFinite(d.height)) return null;
  return Math.min(Math.max(Math.round(d.height), 40), 4000);
}

/** Only pages on the connected SnappyStub address may be opened inside the checkout window. */
export function isSnappyUrl(url: string, origin: string): boolean {
  try { return new URL(url).origin === new URL(origin).origin && new URL(url).protocol === "https:"; } catch { return false; }
}

export function snappyEmbedUrl(origin: string, widgetId: string): string | null {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(widgetId) && isSnappyUrl(origin, origin) ? `${new URL(origin).origin}/embed/${widgetId.toLowerCase()}` : null;
}
