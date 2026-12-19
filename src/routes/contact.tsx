import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { ContactForm } from "@/components/pono/ContactForm";

export const Route = createFileRoute("/contact")({
  validateSearch: zodValidator(z.object({ subject: fallback(z.string(), "").default("") })),
  head: () => ({ meta: [
    { title: "Contact O2 Entertainment" }, { name: "description", content: "Questions about tickets, events, bookings or partnerships? Contact the O2 Entertainment team." },
    { property: "og:title", content: "Contact O2 Entertainment" }, { property: "og:description", content: "Get in touch with the O2 Entertainment team." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => {
    const { subject } = Route.useSearch();
    return (
      <div className="container-pono grid max-w-5xl gap-12 py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div>
          <h1 className="text-4xl font-extrabold">Contact us</h1>
          <p className="mt-3 text-muted-foreground">Ticket help, artist bookings, organizer questions or partnerships — we're here to help.</p>
          <dl className="mt-8 space-y-4 text-sm">
            <div><dt className="font-semibold">Email</dt><dd>hello@o2entertainment.example</dd></div>
            <div><dt className="font-semibold">Hours</dt><dd>Mon–Fri, 9am–6pm ET</dd></div>
            <div><dt className="font-semibold">Office</dt><dd>Ottawa, Ontario (sample address)</dd></div>
          </dl>
        </div>
        <ContactForm kind="contact" subject={subject} cta="Send message" />
      </div>
    );
  },
});
