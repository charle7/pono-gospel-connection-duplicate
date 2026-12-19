import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { zodValidator } from "@tanstack/zod-adapter";
import { listEvents } from "@/lib/pono.functions";
import { eventSearchSchema } from "@/lib/event-search";
import { EventExplorer } from "@/components/pono/EventExplorer";

export const eventsQuery = queryOptions({ queryKey: ["events"], queryFn: () => listEvents() });

export const Route = createFileRoute("/events/")({
  validateSearch: zodValidator(eventSearchSchema),
  head: () => ({ meta: [
    { title: "Gospel Events in Canada — O2 Entertainment" },
    { name: "description", content: "Search gospel concerts, worship nights, festivals and conferences by city, date, category and price." },
    { property: "og:title", content: "Gospel Events in Canada — O2 Entertainment" },
    { property: "og:description", content: "Search gospel concerts, worship nights and festivals across Canada." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(eventsQuery),
  component: EventsPage,
});

function EventsPage() {
  const { data } = useSuspenseQuery(eventsQuery);
  return <EventExplorer events={data} search={Route.useSearch()} title="Events" path="/events" />;
}
