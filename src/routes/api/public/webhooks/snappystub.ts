import { createFileRoute } from "@tanstack/react-router";
import { snappyWebhookSchema, verifySnappySignature } from "@/lib/snappystub";

const reply = (status: number, result: string) => Response.json({ result }, { status, headers: { "Cache-Control": "no-store" } });

/** Sale and refund notifications from SnappyStub. The signature is checked on the raw body before anything is read or saved. */
export const Route = createFileRoute("/api/public/webhooks/snappystub")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["SNAPPYSTUB_WEBHOOK_SECRET"] ?? "";
        if (!secret) return reply(503, "not_configured");
        const body = await request.text();
        if (body.length > 100_000) return reply(413, "too_large");
        if (!(await verifySnappySignature(body, request.headers.get("snappystub-signature"), secret))) return reply(401, "invalid_signature");
        const delivery = request.headers.get("snappystub-delivery") ?? "";
        let json: unknown;
        try { json = JSON.parse(body); } catch { return reply(400, "invalid_body"); }
        const payload = snappyWebhookSchema.safeParse(json);
        if (!payload.success || delivery.length < 1 || delivery.length > 120) return reply(400, "invalid_body");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { type, id, created } = payload.data;
        const r = await supabaseAdmin.rpc("snappystub_record_webhook", {
          p_delivery: delivery, p_payload: { id, type, created, data: payload.data.type === "ping" ? {} : payload.data.data },
        });
        if (r.error) { console.error("snappystub_record_webhook", r.error.message); return reply(500, "not_saved"); }
        return reply(200, r.data ?? "processed");
      },
    },
  },
});
