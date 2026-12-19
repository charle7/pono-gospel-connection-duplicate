import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Scheduled refresh of SnappyStub events and ticket availability. */
export const Route = createFileRoute("/api/public/snappystub-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const { syncSnappyEvents } = await import("@/lib/snappystub.server");
        const r = await syncSnappyEvents();
        return Response.json(r.ok ? { synced: r.count } : { synced: 0, note: r.error });
      },
    },
  },
});
