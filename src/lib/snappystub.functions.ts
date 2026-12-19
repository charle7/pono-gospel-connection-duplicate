import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { publicDb } from "./pono.server";
import { isSnappyUrl, snappyEmbedUrl } from "./snappystub";
import { createSnappyCheckout, snappyKeys, snappySettings, syncSnappyEvents } from "./snappystub.server";

/** The multi-event widget address, or null until an admin saves a widget. */
export const getSnappyWidget = createServerFn({ method: "GET" }).handler(async () => {
  const s = await snappySettings();
  return { origin: s.origin, widgetId: s.gridWidgetId, src: s.gridWidgetId ? snappyEmbedUrl(s.origin, s.gridWidgetId) : null };
});

const checkoutInput = z.object({
  eventId: z.string().uuid(), email: z.string().trim().email().max(254), requestId: z.string().min(16).max(80),
  items: z.array(z.object({ ticketTypeId: z.string().uuid(), quantity: z.number().int().min(1).max(10) })).min(1).max(20),
});

/** Starts a SnappyStub checkout for one event. Returns a link to show in the checkout window, or a plain message. */
export const startSnappyCheckout = createServerFn({ method: "POST" })
  .inputValidator((d) => checkoutInput.parse(d))
  .handler(async ({ data }): Promise<{ url: string; held: boolean } | { error: string }> => {
    const { data: ev } = await publicDb().from("events")
      .select("ticketing_provider,snappystub_slug,snappystub_url,ticket_types(id,snappystub_ticket_type_id)").eq("id", data.eventId).maybeSingle();
    if (!ev || ev.ticketing_provider !== "snappystub" || !ev.snappystub_slug) return { error: "This event is not sold through SnappyStub." };
    const items = data.items.flatMap((i) => {
      const id = ev.ticket_types.find((t) => t.id === i.ticketTypeId)?.snappystub_ticket_type_id;
      return id ? [{ ticket_type_id: id, quantity: i.quantity }] : [];
    });
    if (items.length !== data.items.length) return { error: "One of those tickets is no longer on sale. Refresh the page and try again." };
    const r = await createSnappyCheckout({ event_slug: ev.snappystub_slug, buyer_email: data.email, items }, data.requestId);
    if (r.url && isSnappyUrl(r.url, r.origin)) return { url: r.url, held: true };
    // No key on this host, or SnappyStub is unreachable: send the buyer to the event's own SnappyStub page instead.
    if ((r.code === "not_connected" || r.code === "request_failed") && ev.snappystub_url && isSnappyUrl(ev.snappystub_url, r.origin)) return { url: ev.snappystub_url, held: false };
    if (r.code === "reservation_failed") return { error: "Those tickets could not be held. They may have just sold out." };
    return { error: "Checkout could not be started. Please try again in a moment." };
  });

const adminOnly = async (context: { supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null; error: unknown }> }; userId: string }) => {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !data) throw new Error("Forbidden");
};

/** Whether each secret is saved. Never returns a value. */
export const getSnappyStatus = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await adminOnly(context);
  const k = snappyKeys();
  return { apiKeySet: k.apiKey.length > 0, webhookSecretSet: k.webhookSecret.length > 0 };
});

export const syncSnappyNow = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await adminOnly(context);
  return await syncSnappyEvents();
});
