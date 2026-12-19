# Pono roadmap
Done: public site; unique photos for every event and artist; accounts (email, Google, Lovable), My Tickets with QR e-tickets; test checkout with discount codes; waitlists; refund requests + approval; check-in scanner; organizer dashboard; super admin (analytics, content, codes, inbox, people, demo data + readiness check); synthetic sales data.
Done: replaced the fictional artist directory with 20 real artists; imported 20 direct YouTube videos with two official replacements; privacy-enhanced playback, searchable gallery, six homepage videos, artist profiles and related artists; admin video management, playback verification history and daily metadata health schedule; 19 reviewed licensed portraits with attribution; all 20 videos observed playing on desktop, fullscreen and mobile checks passed.
Done: migrated the O2 legacy media library with 16 inventoried source records, protected master archives, optimized web media, searchable gallery, verified historical archive, rights-gated private admin uploads and collection management. Existing events, artists, tickets and the old O2 site were not deactivated or overwritten.
Done: SnappyStub ticketing connection — hourly event and availability updates, ticket tiers and pop-up checkout, optional all-dates widget on Event tickets, signed sale/refund notifications with duplicate protection, admin SnappyStub section.
In progress: make SnappyStub the only checkout on every event; block the built-in test checkout everywhere and show a not-yet-connected state for events without synced SnappyStub tickets.

Open:
- Fred Hammond portrait — waiting for a correctly identified, suitably licensed image; initials and a pending-review notice are shown meanwhile
- Real card payments through Stripe — not needed for SnappyStub ticket sales; waiting on a separate user request
- SnappyStub go-live — user has the website address and credentials; secure connection and signing-secret entry still need to be completed
- SnappyStub website verification — the supplied code must be added as a DNS TXT record; waiting for a custom domain because the Vercel subdomain cannot accept one
