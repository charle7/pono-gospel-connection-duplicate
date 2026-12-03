import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/video-health")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { checkVideoHealth } = await import("@/lib/video-health.server");
        const results = await checkVideoHealth(supabaseAdmin);
        return Response.json({ checked: results.length, unavailable: results.filter((r) => r.status === "unavailable").length, note: "Metadata availability only; no playback verification claimed." });
      },
    },
  },
});
