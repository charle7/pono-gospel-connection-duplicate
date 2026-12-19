import { publicDb } from "./pono.server";
import { SNAPPYSTUB_DEFAULT_ORIGIN, snappyEventsSchema } from "./snappystub";

/** Secrets stay on the server: read inside handlers only, never returned to a page. */
export function snappyKeys() {
  const connectionKey = process.env["UDC_SNAPPYSTUB_API_KEY"] ?? "";
  const gatewayKey = process.env["LOVABLE_API_KEY"] ?? "";
  return { apiKey: connectionKey && gatewayKey ? connectionKey : "", webhookSecret: process.env["SNAPPYSTUB_WEBHOOK_SECRET"] ?? "", gatewayKey };
}

export async function snappySettings(): Promise<{ origin: string; gridWidgetId: string | null }> {
  const { data } = await publicDb().from("snappystub_settings").select("app_origin,grid_widget_id").maybeSingle();
  return { origin: data?.app_origin ?? SNAPPYSTUB_DEFAULT_ORIGIN, gridWidgetId: data?.grid_widget_id ?? null };
}

async function api(path: string, apiKey: string, init: RequestInit = {}) {
  const { origin } = await snappySettings();
  const { gatewayKey } = snappyKeys();
  const res = await fetch(`https://connector-gateway.lovable.dev/udc_snappystub${path}`, {
    ...init, redirect: "manual", signal: AbortSignal.timeout(10_000),
    headers: { ...(init.headers as Record<string, string> | undefined), Authorization: `Bearer ${gatewayKey}`, "X-Connection-Api-Key": apiKey, Accept: "application/json" },
  });
  const json = (res.headers.get("content-type") ?? "").includes("json") ? ((await res.json().catch(() => null)) as { data?: unknown; error?: { code?: string } } | null) : null;
  return { origin, status: res.status, ok: res.ok, data: json?.data, code: json?.error?.code ?? "" };
}

export type SyncResult = { ok: true; count: number } | { ok: false; error: string };

/** Pulls the published SnappyStub events and applies them in one database step. */
export async function syncSnappyEvents(): Promise<SyncResult> {
  const { apiKey } = snappyKeys();
  if (!apiKey) return { ok: false, error: "The SnappyStub key has not been added yet." };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const fail = async (error: string): Promise<SyncResult> => {
    await supabaseAdmin.from("snappystub_settings").update({ last_sync_error: error, updated_at: new Date().toISOString() }).eq("id", true);
    return { ok: false, error };
  };
  let r: Awaited<ReturnType<typeof api>>;
  try { r = await api("/events", apiKey); } catch { return fail("SnappyStub could not be reached."); }
  if (r.status === 401) return fail("SnappyStub refused the key. Check that it is current and allowed to read events.");
  if (r.status === 404) return fail("SnappyStub's live site does not offer its event feed yet. Publish SnappyStub, then try again.");
  const events = snappyEventsSchema.safeParse(r.data);
  if (!r.ok || !events.success) { console.error("snappystub events", r.status, events.success ? "" : events.error.message); return fail("SnappyStub sent an answer that could not be read."); }
  const done = await supabaseAdmin.rpc("snappystub_sync_events", { p_events: events.data, p_origin: r.origin });
  if (done.error) { console.error("snappystub_sync_events", done.error.message); return fail("The events could not be saved."); }
  return { ok: true, count: done.data ?? 0 };
}

/** Holds tickets on SnappyStub and returns its hosted checkout link. Prices and stock are decided by SnappyStub. */
export async function createSnappyCheckout(input: { event_slug: string; buyer_email: string; items: { ticket_type_id: string; quantity: number }[] }, idempotencyKey: string) {
  const { apiKey } = snappyKeys();
  if (!apiKey) return { url: null, code: "not_connected", origin: (await snappySettings()).origin };
  let r: Awaited<ReturnType<typeof api>>;
  // Unreachable or timed out: report it as a failed request so the buyer is sent to the event's SnappyStub page.
  try { r = await api("/checkout-sessions", apiKey, { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey }, body: JSON.stringify(input) }); }
  catch { return { url: null, code: "request_failed", origin: (await snappySettings()).origin }; }
  const url = (r.data as { checkout_url?: unknown } | undefined)?.checkout_url;
  return { url: r.ok && typeof url === "string" ? url : null, code: r.code || (r.ok ? "" : "request_failed"), origin: r.origin };
}
