import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { zodValidator } from "@tanstack/zod-adapter";
import { listEvents } from "@/lib/pono.functions";
import { getSnappyWidget } from "@/lib/snappystub.functions";
import { eventSearchSchema } from "@/lib/event-search";
import { EventExplorer } from "@/components/pono/EventExplorer";
import { SnappyWidget } from "@/components/pono/SnappyWidget";

const q = queryOptions({ queryKey: ["events"], queryFn: () => listEvents() });
const widgetQuery = queryOptions({ queryKey: ["snappystub-widget"], queryFn: () => getSnappyWidget() });

export const Route = createFileRoute("/event-tickets")({
  validateSearch: zodValidator(eventSearchSchema.extend({ available: eventSearchSchema.shape.available.default(true) })),
  head: () => ({ meta: [
    { title: "Event Tickets — O2 Entertainment" },
    { name: "description", content: "Gospel concert and worship event tickets on sale now across Canada." },
    { property: "og:title", content: "Event Tickets — O2 Entertainment" },
    { property: "og:description", content: "Gospel concert and worship event tickets on sale now." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(q), context.queryClient.ensureQueryData(widgetQuery)]),
  component: EventTickets,
});

function EventTickets() {
  const { data: events } = useSuspenseQuery(q);
  const { data: widget } = useSuspenseQuery(widgetQuery);
  return (
    <>
      <EventExplorer events={events} search={Route.useSearch()} title="Event tickets" path="/event-tickets" />
      {widget.src && widget.widgetId && (
        <section className="container-pono mt-16">
          <h2 className="text-2xl font-bold">All dates on SnappyStub</h2>
          <p className="mt-2 text-sm text-muted-foreground">Every O2 Entertainment date currently on sale, straight from our ticketing partner.</p>
          <div className="mt-6"><SnappyWidget src={widget.src} origin={widget.origin} widgetId={widget.widgetId} title="O2 Entertainment dates on SnappyStub" /></div>
        </section>
      )}
    </>
  );
}
