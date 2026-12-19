import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { zodValidator } from "@tanstack/zod-adapter";
import { listEvents } from "@/lib/pono.functions";
import { eventSearchSchema } from "@/lib/event-search";
import { EventExplorer } from "@/components/pono/EventExplorer";

const q = queryOptions({ queryKey: ["events"], queryFn: () => listEvents() });

export const Route = createFileRoute("/event-tickets")({
  validateSearch: zodValidator(eventSearchSchema.extend({ available: eventSearchSchema.shape.available.default(true) })),
  head: () => ({ meta: [
    { title: "Event Tickets — O2 Entertainment" },
    { name: "description", content: "Gospel concert and worship event tickets on sale now across Canada." },
    { property: "og:title", content: "Event Tickets — O2 Entertainment" },
    { property: "og:description", content: "Gospel concert and worship event tickets on sale now." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: () => <EventExplorer events={useSuspenseQuery(q).data} search={Route.useSearch()} title="Event tickets" path="/event-tickets" />,
});
