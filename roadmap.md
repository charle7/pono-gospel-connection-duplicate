# Pono roadmap
Done: public site; unique photos for every event and artist; accounts (email, Google, Lovable), My Tickets with QR e-tickets; test checkout with discount codes; waitlists; refund requests + approval; check-in scanner; organizer dashboard; super admin (analytics, content, codes, inbox, people, demo data + readiness check); synthetic sales data.
Done: replaced the fictional artist directory with 20 real artists; imported 20 direct YouTube videos with two official replacements; privacy-enhanced playback, searchable gallery, six homepage videos, artist profiles and related artists; admin video management, playback verification history and daily metadata health schedule; 19 reviewed licensed portraits with attribution; all 20 videos observed playing on desktop, fullscreen and mobile checks passed.
Done: migrated the O2 legacy media library with 16 inventoried source records, protected master archives, optimized web media, searchable gallery, verified historical archive, rights-gated private admin uploads and collection management. Existing events, artists, tickets and the old O2 site were not deactivated or overwritten.
Done: SnappyStub ticketing connection — hourly event and availability updates, ticket tiers and pop-up checkout, optional all-dates widget on Event tickets, signed sale/refund notifications with duplicate protection, admin SnappyStub section.
Done: SnappyStub-only checkout on every event; built-in orders and synthetic sales generation blocked; older event pages stay visible without purchasing until SnappyStub ticket data is synced. Connected SnappyStub securely; its published event feed currently returns no events.
Done: verified the existing webhook signature checks and database duplicate protection; requested Lovable publication and supplied the exact stable HTTPS registration URL.
Open: webhook publication confirmation — the first post-publication request still returned 404 while the new deployment was pending; signed end-to-end processing awaits the signing secret in Project Settings → Secrets.

Open:
- Fred Hammond portrait — waiting for a correctly identified, suitably licensed image; initials and a pending-review notice are shown meanwhile
- Real card payments through Stripe — not needed for SnappyStub ticket sales; waiting on a separate user request
- SnappyStub go-live — connection verified; waiting for published SnappyStub events and SNAPPYSTUB_WEBHOOK_SECRET entered through Project Settings → Secrets
- SnappyStub website verification — supplied code requires a DNS TXT record for the O2 website; the user supplied the SnappyStub service address, not a custom O2 domain
- Vercel webhook deployment — supplied deployment URL requires login; use the public Lovable receiver unless Vercel protection and server credentials are configured
